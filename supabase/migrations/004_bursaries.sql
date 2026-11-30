-- Bursaries, and the rows behind the student and payment filters. Run after 003_core_screens.sql.
--
-- A bursary type is a standing discount, such as "Staff Child: 50% off". A student has at
-- most one bursary, given to them directly ('individual') or inherited from their payment
-- group ('group'). A direct one always wins over the group's.
--
-- Bursaries never change a term after the fact. Each term keeps its own copy of a student's
-- bursary in term_bursaries. The copy is made when the term becomes current, and replaced
-- when a bursary is given, changed or edited during that term. Removing a bursary leaves the
-- current term's copy alone, so the discount stops from the next term.
--
-- How a bill is worked out (same as lib/student-finance.ts):
--   1. Fee-item adjustments, each capped at its item.
--   2. The bursary: a percentage or fixed amount off the items it covers, using their
--      standard amounts, capped at what is left after step 1.
--   3. Whole-bill adjustments, capped at what is left.
--
-- Same access model as 002 and 003: RLS on with no policies, and every function below is
-- execute-only for service_role. Every RAISE EXCEPTION message is shown to staff as written.

CREATE TABLE bursary_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  discount_mode TEXT NOT NULL CHECK (discount_mode IN ('percentage', 'fixed')),
  -- 50 means 50% for a percentage, or ₦50 for a fixed amount.
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  applies_to TEXT NOT NULL CHECK (applies_to IN ('all_fees', 'specific_items')),
  -- fee_categories ids, set only when applies_to is 'specific_items'.
  applicable_fee_items UUID[],
  color TEXT NOT NULL CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  created_by UUID REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (discount_mode = 'fixed' OR discount_value <= 100),
  CHECK ((applies_to = 'all_fees') = (applicable_fee_items IS NULL)),
  CHECK (applicable_fee_items IS NULL OR cardinality(applicable_fee_items) > 0)
);

CREATE TABLE student_bursaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- UNIQUE: one bursary per student.
  student_id UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  bursary_type_id UUID NOT NULL REFERENCES bursary_types(id),
  assigned_by UUID REFERENCES staff(id),
  source TEXT NOT NULL CHECK (source IN ('individual', 'group')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE payment_group_bursary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL UNIQUE REFERENCES payment_groups(id) ON DELETE CASCADE,
  bursary_type_id UUID NOT NULL REFERENCES bursary_types(id),
  assigned_by UUID REFERENCES staff(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The bursary each student had in each term, copied from the type so that later edits,
-- removals and deletions never change a term that has already been billed.
CREATE TABLE term_bursaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES academic_sessions(id),
  term_id UUID NOT NULL REFERENCES terms(id),
  bursary_type_id UUID REFERENCES bursary_types(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  discount_mode TEXT NOT NULL CHECK (discount_mode IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  applies_to TEXT NOT NULL CHECK (applies_to IN ('all_fees', 'specific_items')),
  applicable_fee_items UUID[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, term_id)
);

-- What the student was charged for the term when the payment was recorded, for the audit
-- trail: fees before any discount, the bursary taken off, and what was due after every
-- discount. NULL on payments recorded before this migration.
ALTER TABLE payments
  ADD COLUMN original_fees NUMERIC(12,2),
  ADD COLUMN bursary_name TEXT,
  ADD COLUMN bursary_discount NUMERIC(12,2),
  ADD COLUMN discounted_fees NUMERIC(12,2);

CREATE UNIQUE INDEX bursary_types_school_name ON bursary_types(school_id, lower(name));
CREATE INDEX idx_student_bursaries_type ON student_bursaries(bursary_type_id);
CREATE INDEX idx_payment_group_bursary_type ON payment_group_bursary(bursary_type_id);
CREATE INDEX idx_term_bursaries_term ON term_bursaries(term_id);

CREATE TRIGGER trg_bursary_types_updated BEFORE UPDATE ON bursary_types
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE bursary_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_bursaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_group_bursary ENABLE ROW LEVEL SECURITY;
ALTER TABLE term_bursaries ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Balances, now with bursaries. Same columns as before, plus the standard fees and the
-- bursary, so payment screens can show the original amount and the discount.
-- ---------------------------------------------------------------------------
DROP FUNCTION term_student_balances(UUID, UUID, UUID);

CREATE FUNCTION term_student_balances(p_school UUID, p_session UUID, p_term UUID)
RETURNS TABLE (
  student_id UUID,
  student_name TEXT,
  admission_number TEXT,
  class_name TEXT,
  student_status TEXT,
  fees NUMERIC,
  paid NUMERIC,
  outstanding NUMERIC,
  standard_fees NUMERIC,
  bursary_name TEXT,
  bursary_mode TEXT,
  bursary_value NUMERIC,
  bursary_discount NUMERIC
)
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH charged AS (
    SELECT e.student_id AS sid, fa.fee_category_id AS cid, fa.amount
    FROM enrollments e
    JOIN fee_assignments fa ON fa.class_id = e.class_id AND fa.session_id = p_session AND fa.term_id = p_term
    WHERE e.session_id = p_session
  ),
  item_bills AS (
    SELECT c.sid,
      SUM(c.amount) AS standard,
      SUM(LEAST(c.amount, COALESCE((
        SELECT SUM(a.amount) FROM fee_adjustments a
        WHERE a.student_id = c.sid AND a.session_id = p_session AND a.term_id = p_term
          AND a.fee_category_id = c.cid
      ), 0))) AS item_discounts
    FROM charged c
    GROUP BY c.sid
  ),
  bursaries AS (
    SELECT tb.student_id AS sid, tb.name, tb.discount_mode, tb.discount_value,
      CASE WHEN tb.discount_mode = 'percentage'
        THEN round(COALESCE(SUM(c.amount), 0) * tb.discount_value / 100, 2)
        ELSE LEAST(tb.discount_value, COALESCE(SUM(c.amount), 0))
      END AS amount
    FROM term_bursaries tb
    LEFT JOIN charged c ON c.sid = tb.student_id
      AND (tb.applies_to = 'all_fees' OR c.cid = ANY(tb.applicable_fee_items))
    WHERE tb.session_id = p_session AND tb.term_id = p_term
    GROUP BY tb.student_id, tb.name, tb.discount_mode, tb.discount_value
  ),
  whole_bill AS (
    SELECT a.student_id AS sid, SUM(a.amount) AS amount
    FROM fee_adjustments a
    WHERE a.session_id = p_session AND a.term_id = p_term AND a.fee_category_id IS NULL
    GROUP BY a.student_id
  ),
  paid_so_far AS (
    SELECT p.student_id AS sid, SUM(p.amount) AS amount
    FROM payments p
    WHERE p.session_id = p_session AND p.term_id = p_term
    GROUP BY p.student_id
  ),
  steps AS (
    SELECT s.id AS sid,
      COALESCE(ib.standard, 0) AS standard,
      COALESCE(ib.standard, 0) - COALESCE(ib.item_discounts, 0) AS after_items,
      bu.name AS bursary_name, bu.discount_mode, bu.discount_value,
      COALESCE(bu.amount, 0) AS bursary_uncapped,
      COALESCE(wb.amount, 0) AS whole_bill,
      COALESCE(pf.amount, 0) AS paid
    FROM students s
    LEFT JOIN item_bills ib ON ib.sid = s.id
    LEFT JOIN bursaries bu ON bu.sid = s.id
    LEFT JOIN whole_bill wb ON wb.sid = s.id
    LEFT JOIN paid_so_far pf ON pf.sid = s.id
    WHERE s.school_id = p_school
  ),
  bills AS (
    SELECT st.*,
      LEAST(st.bursary_uncapped, st.after_items) AS bursary,
      GREATEST(st.after_items - LEAST(st.bursary_uncapped, st.after_items) - st.whole_bill, 0) AS fees
    FROM steps st
  )
  SELECT s.id,
    btrim(s.first_name || ' ' || s.last_name),
    s.admission_number,
    c.name,
    s.status,
    b.fees,
    b.paid,
    GREATEST(b.fees - b.paid, 0),
    b.standard,
    b.bursary_name,
    b.discount_mode,
    b.discount_value,
    b.bursary
  FROM students s
  JOIN bills b ON b.sid = s.id
  LEFT JOIN enrollments e ON e.student_id = s.id AND e.session_id = p_session
  LEFT JOIN classes c ON c.id = e.class_id
$$;

-- Copies these students' bursaries into the school's current term, replacing that term's
-- copy. Students without a bursary keep whatever copy the term already has. Does nothing
-- when no term is current.
CREATE FUNCTION copy_bursaries_to_current_term(p_school UUID, p_students UUID[])
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_period RECORD;
BEGIN
  SELECT * INTO v_period FROM current_school_period(p_school);
  IF v_period.session_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO term_bursaries (student_id, session_id, term_id, bursary_type_id, name, discount_mode, discount_value, applies_to, applicable_fee_items)
  SELECT sb.student_id, v_period.session_id, v_period.term_id, bt.id, bt.name, bt.discount_mode, bt.discount_value, bt.applies_to, bt.applicable_fee_items
  FROM student_bursaries sb
  JOIN bursary_types bt ON bt.id = sb.bursary_type_id
  WHERE bt.school_id = p_school AND sb.student_id = ANY(p_students)
  ON CONFLICT (student_id, term_id) DO UPDATE SET
    bursary_type_id = EXCLUDED.bursary_type_id,
    name = EXCLUDED.name,
    discount_mode = EXCLUDED.discount_mode,
    discount_value = EXCLUDED.discount_value,
    applies_to = EXCLUDED.applies_to,
    applicable_fee_items = EXCLUDED.applicable_fee_items,
    updated_at = now();
END;
$$;

-- ---------------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------------

-- One row per student for the Students list. Callers filter, sort and page it through
-- PostgREST. all_count is every student before those filters, for "Showing 24 of 156".
CREATE FUNCTION student_list_rows(p_school UUID, p_session UUID, p_term UUID)
RETURNS TABLE (
  student_id UUID,
  student_name TEXT,
  admission_number TEXT,
  class_name TEXT,
  class_order INTEGER,
  student_status TEXT,
  fees NUMERIC,
  paid NUMERIC,
  outstanding NUMERIC,
  bursary_type_id UUID,
  bursary_name TEXT,
  bursary_mode TEXT,
  bursary_value NUMERIC,
  bursary_color TEXT,
  bursary_source TEXT,
  group_id UUID,
  group_name TEXT,
  all_count BIGINT
)
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT b.student_id, b.student_name, b.admission_number, b.class_name, c.sort_order, b.student_status,
    b.fees, b.paid, b.outstanding,
    bt.id, bt.name, bt.discount_mode, bt.discount_value, bt.color, sb.source,
    g.id, g.name,
    COUNT(*) OVER ()
  FROM term_student_balances(p_school, p_session, p_term) b
  LEFT JOIN enrollments e ON e.student_id = b.student_id AND e.session_id = p_session
  LEFT JOIN classes c ON c.id = e.class_id
  LEFT JOIN student_bursaries sb ON sb.student_id = b.student_id
  LEFT JOIN bursary_types bt ON bt.id = sb.bursary_type_id
  LEFT JOIN payment_group_members m ON m.student_id = b.student_id
  LEFT JOIN payment_groups g ON g.id = m.group_id
$$;

-- One row per payment for the Payments list, with the bursary that applied that term and
-- what the student still owes for that term today. Callers filter, sort and page it.
CREATE FUNCTION payment_list_rows(p_school UUID)
RETURNS TABLE (
  id UUID,
  receipt_number TEXT,
  student_id UUID,
  student_name TEXT,
  admission_number TEXT,
  class_name TEXT,
  amount NUMERIC,
  payment_method TEXT,
  payment_date DATE,
  transaction_reference TEXT,
  recorded_by_name TEXT,
  session_id UUID,
  term_id UUID,
  session_name TEXT,
  term_name TEXT,
  group_name TEXT,
  created_at TIMESTAMPTZ,
  bursary_type_id UUID,
  bursary_name TEXT,
  term_outstanding NUMERIC,
  all_count BIGINT
)
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH periods AS (
    SELECT DISTINCT p.session_id, p.term_id FROM payments p WHERE p.school_id = p_school
  ),
  balances AS (
    SELECT pr.term_id, b.student_id, b.outstanding
    FROM periods pr
    CROSS JOIN LATERAL term_student_balances(p_school, pr.session_id, pr.term_id) b
  )
  SELECT r.id, r.receipt_number, r.student_id, r.student_name, r.admission_number, r.class_name,
    r.amount, r.payment_method, r.payment_date, r.transaction_reference, r.recorded_by_name,
    r.session_id, r.term_id, r.session_name, r.term_name, r.group_name, r.created_at,
    tb.bursary_type_id, tb.name, bal.outstanding,
    COUNT(*) OVER ()
  FROM payment_rows(p_school) r
  LEFT JOIN term_bursaries tb ON tb.student_id = r.student_id AND tb.term_id = r.term_id
  LEFT JOIN balances bal ON bal.student_id = r.student_id AND bal.term_id = r.term_id
$$;

CREATE FUNCTION list_bursary_types(p_school UUID)
RETURNS JSONB LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', bt.id,
    'name', bt.name,
    'discount_mode', bt.discount_mode,
    'discount_value', bt.discount_value,
    'applies_to', bt.applies_to,
    'applicable_fee_items', COALESCE(to_jsonb(bt.applicable_fee_items), '[]'::jsonb),
    'item_names', COALESCE((
      SELECT jsonb_agg(fc.name ORDER BY fc.name) FROM fee_categories fc WHERE fc.id = ANY(bt.applicable_fee_items)
    ), '[]'::jsonb),
    'color', bt.color,
    'student_count', (SELECT COUNT(*) FROM student_bursaries sb WHERE sb.bursary_type_id = bt.id),
    'group_count', (SELECT COUNT(*) FROM payment_group_bursary gb WHERE gb.bursary_type_id = bt.id)
  ) ORDER BY lower(bt.name), bt.id), '[]'::jsonb)
  FROM bursary_types bt
  WHERE bt.school_id = p_school
$$;

-- Replaces 003's version: adds the student's bursary, each term's bursary copy and their group.
CREATE OR REPLACE FUNCTION student_profile(p_school UUID, p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'id', s.id,
    'first_name', s.first_name,
    'last_name', s.last_name,
    'middle_name', s.middle_name,
    'admission_number', s.admission_number,
    'gender', s.gender,
    'date_of_birth', s.date_of_birth,
    'date_of_admission', s.date_of_admission,
    'status', s.status,
    'guardians', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id,
        'full_name', g.full_name,
        'phone', g.phone,
        'email', g.email,
        'address', g.address,
        'relationship', sg.relationship,
        'is_primary', sg.is_primary
      ) ORDER BY sg.is_primary DESC, g.full_name)
      FROM student_guardians sg
      JOIN guardians g ON g.id = sg.guardian_id
      WHERE sg.student_id = s.id
    ), '[]'::jsonb),
    'enrollments', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'session_id', e.session_id,
        'session_name', se.name,
        'class_id', e.class_id,
        'class_name', c.name,
        'admission_type', e.admission_type,
        'status', e.status
      ) ORDER BY se.start_date DESC)
      FROM enrollments e
      JOIN academic_sessions se ON se.id = e.session_id
      JOIN classes c ON c.id = e.class_id
      WHERE e.student_id = s.id
    ), '[]'::jsonb),
    'fee_items', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'session_name', se.name,
        'term_name', t.name,
        'category_id', fc.id,
        'category_name', fc.name,
        'amount', fa.amount
      ) ORDER BY se.start_date, t.start_date, fc.name)
      FROM enrollments e
      JOIN fee_assignments fa ON fa.class_id = e.class_id AND fa.session_id = e.session_id
      JOIN fee_categories fc ON fc.id = fa.fee_category_id
      JOIN academic_sessions se ON se.id = e.session_id
      JOIN terms t ON t.id = fa.term_id
      WHERE e.student_id = s.id
    ), '[]'::jsonb),
    'adjustments', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id,
        'adjustment_type', a.adjustment_type,
        'amount', a.amount,
        'reason', a.reason,
        'category_id', a.fee_category_id,
        'category_name', fc.name,
        'session_name', se.name,
        'term_name', t.name
      ) ORDER BY a.created_at)
      FROM fee_adjustments a
      JOIN academic_sessions se ON se.id = a.session_id
      JOIN terms t ON t.id = a.term_id
      LEFT JOIN fee_categories fc ON fc.id = a.fee_category_id
      WHERE a.student_id = s.id
    ), '[]'::jsonb),
    'bursary', (
      SELECT jsonb_build_object(
        'type_id', bt.id,
        'name', bt.name,
        'discount_mode', bt.discount_mode,
        'discount_value', bt.discount_value,
        'color', bt.color,
        'source', sb.source
      )
      FROM student_bursaries sb
      JOIN bursary_types bt ON bt.id = sb.bursary_type_id
      WHERE sb.student_id = s.id
    ),
    'term_bursaries', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'session_name', se.name,
        'term_name', t.name,
        'name', tb.name,
        'discount_mode', tb.discount_mode,
        'discount_value', tb.discount_value,
        'applies_to', tb.applies_to,
        'applicable_fee_items', COALESCE(to_jsonb(tb.applicable_fee_items), '[]'::jsonb)
      ) ORDER BY se.start_date, t.start_date)
      FROM term_bursaries tb
      JOIN academic_sessions se ON se.id = tb.session_id
      JOIN terms t ON t.id = tb.term_id
      WHERE tb.student_id = s.id
    ), '[]'::jsonb),
    'group', (
      SELECT jsonb_build_object('id', g.id, 'name', g.name)
      FROM payment_group_members m
      JOIN payment_groups g ON g.id = m.group_id
      WHERE m.student_id = s.id
    )
  )
  FROM students s
  WHERE s.id = p_student AND s.school_id = p_school
$$;

-- Replaces 002's version: adds the group's bursary, and each member's bursary and discount.
CREATE OR REPLACE FUNCTION payment_group_detail(p_school UUID, p_group UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  v_group payment_groups;
  v_period RECORD;
  v_members JSONB;
  v_total NUMERIC;
BEGIN
  SELECT * INTO v_group FROM payment_groups WHERE id = p_group AND school_id = p_school;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_period FROM current_school_period(p_school);

  SELECT
    COALESCE(jsonb_agg(jsonb_build_object(
      'student_id', b.student_id,
      'student_name', b.student_name,
      'admission_number', b.admission_number,
      'class_name', b.class_name,
      'fees', b.fees,
      'paid', b.paid,
      'outstanding', b.outstanding,
      'standard_fees', b.standard_fees,
      'term_bursary_name', b.bursary_name,
      'term_bursary_mode', b.bursary_mode,
      'term_bursary_value', b.bursary_value,
      'bursary_discount', b.bursary_discount,
      'bursary', (
        SELECT jsonb_build_object('type_id', bt.id, 'name', bt.name, 'discount_mode', bt.discount_mode,
          'discount_value', bt.discount_value, 'color', bt.color, 'source', sb.source)
        FROM student_bursaries sb JOIN bursary_types bt ON bt.id = sb.bursary_type_id
        WHERE sb.student_id = b.student_id
      )
    ) ORDER BY b.student_name, b.student_id), '[]'::jsonb),
    COALESCE(SUM(b.outstanding), 0)
  INTO v_members, v_total
  FROM payment_group_members m
  JOIN term_student_balances(p_school, v_period.session_id, v_period.term_id) b ON b.student_id = m.student_id
  WHERE m.group_id = p_group;

  RETURN jsonb_build_object(
    'id', v_group.id,
    'name', v_group.name,
    'description', v_group.description,
    'period', CASE WHEN v_period.session_id IS NULL THEN NULL
      ELSE jsonb_build_object('session', v_period.session_name, 'term', v_period.term_name) END,
    'members', v_members,
    'total_outstanding', v_total,
    'bursary', (
      SELECT jsonb_build_object('type_id', bt.id, 'name', bt.name, 'discount_mode', bt.discount_mode,
        'discount_value', bt.discount_value, 'color', bt.color, 'source', 'group')
      FROM payment_group_bursary gb JOIN bursary_types bt ON bt.id = gb.bursary_type_id
      WHERE gb.group_id = p_group
    ),
    'payments', list_group_payments(p_school, p_group, 50)
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Bursary types. Writes take the same per-school lock as payments, so a bill cannot
-- change while a payment against it is being checked.
-- ---------------------------------------------------------------------------

-- p_id NULL creates a new type. Editing a type updates the current term for everyone who
-- has it; earlier terms keep what they had.
CREATE FUNCTION save_bursary_type(
  p_school UUID,
  p_id UUID,
  p_name TEXT,
  p_mode TEXT,
  p_value NUMERIC,
  p_applies_to TEXT,
  p_items UUID[],
  p_color TEXT,
  p_staff UUID
)
RETURNS UUID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_id UUID;
  v_items UUID[];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF btrim(COALESCE(p_name, '')) = '' THEN
    RAISE EXCEPTION 'Enter a name for this bursary.';
  END IF;
  IF length(btrim(p_name)) > 80 THEN
    RAISE EXCEPTION 'The name is too long. Use 80 characters or fewer.';
  END IF;
  IF COALESCE(p_mode, '') NOT IN ('percentage', 'fixed') THEN
    RAISE EXCEPTION 'Choose a percentage or a fixed amount.';
  END IF;
  IF p_value IS NULL OR p_value <= 0 OR p_value <> round(p_value, 2) THEN
    RAISE EXCEPTION 'Enter a discount greater than 0.';
  END IF;
  IF p_mode = 'percentage' AND p_value > 100 THEN
    RAISE EXCEPTION 'A percentage discount cannot be more than 100%%.';
  END IF;
  IF COALESCE(p_applies_to, '') NOT IN ('all_fees', 'specific_items') THEN
    RAISE EXCEPTION 'Choose which fees this bursary covers.';
  END IF;
  IF p_color IS NULL OR p_color !~ '^#[0-9a-fA-F]{6}$' THEN
    RAISE EXCEPTION 'Choose a colour for the tag.';
  END IF;

  IF p_applies_to = 'specific_items' THEN
    SELECT array_agg(DISTINCT x) INTO v_items FROM unnest(p_items) x WHERE x IS NOT NULL;
    IF v_items IS NULL THEN
      RAISE EXCEPTION 'Choose at least one fee item for this bursary.';
    END IF;
    IF (SELECT COUNT(*) FROM fee_categories WHERE id = ANY(v_items) AND school_id = p_school) <> cardinality(v_items) THEN
      RAISE EXCEPTION 'One of these fee items no longer exists. Reload the page and try again.';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM bursary_types
    WHERE school_id = p_school AND lower(name) = lower(btrim(p_name)) AND id IS DISTINCT FROM p_id
  ) THEN
    RAISE EXCEPTION 'There is already a bursary called %.', btrim(p_name);
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO bursary_types (school_id, name, discount_mode, discount_value, applies_to, applicable_fee_items, color, created_by)
    VALUES (p_school, btrim(p_name), p_mode, p_value, p_applies_to, v_items, lower(p_color), p_staff)
    RETURNING id INTO v_id;
  ELSE
    UPDATE bursary_types
    SET name = btrim(p_name), discount_mode = p_mode, discount_value = p_value,
      applies_to = p_applies_to, applicable_fee_items = v_items, color = lower(p_color)
    WHERE id = p_id AND school_id = p_school
    RETURNING id INTO v_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'This bursary no longer exists.';
    END IF;

    PERFORM copy_bursaries_to_current_term(p_school, ARRAY(SELECT student_id FROM student_bursaries WHERE bursary_type_id = v_id));
  END IF;

  RETURN v_id;
END;
$$;

CREATE FUNCTION delete_bursary_type(p_school UUID, p_id UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_group TEXT;
  v_students BIGINT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF NOT EXISTS (SELECT 1 FROM bursary_types WHERE id = p_id AND school_id = p_school) THEN
    RAISE EXCEPTION 'This bursary no longer exists.';
  END IF;

  SELECT g.name INTO v_group
  FROM payment_group_bursary gb JOIN payment_groups g ON g.id = gb.group_id
  WHERE gb.bursary_type_id = p_id
  ORDER BY g.name
  LIMIT 1;
  IF v_group IS NOT NULL THEN
    RAISE EXCEPTION 'The group % still has this bursary. Remove it from the group first.', v_group;
  END IF;

  SELECT COUNT(*) INTO v_students FROM student_bursaries WHERE bursary_type_id = p_id;
  IF v_students = 1 THEN
    RAISE EXCEPTION '1 student still has this bursary. Give them a different bursary or remove it first.';
  ELSIF v_students > 1 THEN
    RAISE EXCEPTION '% students still have this bursary. Give them a different bursary or remove it first.', v_students;
  END IF;

  -- Past terms keep their copy of the bursary; only its link to the type goes.
  DELETE FROM bursary_types WHERE id = p_id AND school_id = p_school;
END;
$$;

-- ---------------------------------------------------------------------------
-- Giving and removing bursaries
-- ---------------------------------------------------------------------------

-- Gives a student their own bursary, replacing any they have, from this term on.
CREATE FUNCTION assign_student_bursary(p_school UUID, p_student UUID, p_type UUID, p_staff UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF NOT EXISTS (SELECT 1 FROM students WHERE id = p_student AND school_id = p_school) THEN
    RAISE EXCEPTION 'This student could not be found. Reload the page and try again.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM bursary_types WHERE id = p_type AND school_id = p_school) THEN
    RAISE EXCEPTION 'This bursary no longer exists. Reload the page and try again.';
  END IF;

  INSERT INTO student_bursaries (student_id, bursary_type_id, assigned_by, source)
  VALUES (p_student, p_type, p_staff, 'individual')
  ON CONFLICT (student_id) DO UPDATE SET
    bursary_type_id = EXCLUDED.bursary_type_id,
    assigned_by = EXCLUDED.assigned_by,
    source = 'individual',
    assigned_at = now();

  PERFORM copy_bursaries_to_current_term(p_school, ARRAY[p_student]);
END;
$$;

-- Removes a student's own bursary. The current term keeps its discount; it stops from the
-- next term. If their group has a bursary, they go back to that one straight away.
-- Returns 'removed' or 'group'.
CREATE FUNCTION remove_student_bursary(p_school UUID, p_student UUID, p_staff UUID)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_source TEXT;
  v_group_name TEXT;
  v_group_type UUID;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  SELECT sb.source INTO v_source
  FROM student_bursaries sb JOIN students s ON s.id = sb.student_id
  WHERE sb.student_id = p_student AND s.school_id = p_school;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This student has no bursary to remove. Reload the page to see the latest.';
  END IF;

  SELECT g.name, gb.bursary_type_id INTO v_group_name, v_group_type
  FROM payment_group_members m
  JOIN payment_groups g ON g.id = m.group_id
  LEFT JOIN payment_group_bursary gb ON gb.group_id = g.id
  WHERE m.student_id = p_student;

  IF v_source = 'group' THEN
    RAISE EXCEPTION 'This bursary comes from the group %. Remove it from the group, or take the student out of the group.', COALESCE(v_group_name, 'they are in');
  END IF;

  IF v_group_type IS NOT NULL THEN
    UPDATE student_bursaries
    SET bursary_type_id = v_group_type, source = 'group', assigned_by = p_staff, assigned_at = now()
    WHERE student_id = p_student;
    PERFORM copy_bursaries_to_current_term(p_school, ARRAY[p_student]);
    RETURN 'group';
  END IF;

  DELETE FROM student_bursaries WHERE student_id = p_student;
  RETURN 'removed';
END;
$$;

-- Gives a group a bursary, or changes it. Members with their own bursary keep theirs.
CREATE FUNCTION set_group_bursary(p_school UUID, p_group UUID, p_type UUID, p_staff UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF NOT EXISTS (SELECT 1 FROM payment_groups WHERE id = p_group AND school_id = p_school) THEN
    RAISE EXCEPTION 'This group no longer exists.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM bursary_types WHERE id = p_type AND school_id = p_school) THEN
    RAISE EXCEPTION 'This bursary no longer exists. Reload the page and try again.';
  END IF;

  INSERT INTO payment_group_bursary (group_id, bursary_type_id, assigned_by)
  VALUES (p_group, p_type, p_staff)
  ON CONFLICT (group_id) DO UPDATE SET
    bursary_type_id = EXCLUDED.bursary_type_id,
    assigned_by = EXCLUDED.assigned_by,
    assigned_at = now();

  INSERT INTO student_bursaries (student_id, bursary_type_id, assigned_by, source)
  SELECT m.student_id, p_type, p_staff, 'group'
  FROM payment_group_members m
  WHERE m.group_id = p_group
  ON CONFLICT (student_id) DO UPDATE SET
    bursary_type_id = EXCLUDED.bursary_type_id,
    assigned_by = EXCLUDED.assigned_by,
    assigned_at = now()
  WHERE student_bursaries.source = 'group';

  PERFORM copy_bursaries_to_current_term(p_school, ARRAY(
    SELECT sb.student_id FROM student_bursaries sb
    JOIN payment_group_members m ON m.student_id = sb.student_id
    WHERE m.group_id = p_group AND sb.source = 'group'
  ));
END;
$$;

-- Members lose the group's bursary from the next term. Their own bursaries stay.
CREATE FUNCTION remove_group_bursary(p_school UUID, p_group UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  DELETE FROM payment_group_bursary gb
  USING payment_groups g
  WHERE gb.group_id = g.id AND g.id = p_group AND g.school_id = p_school;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This group has no bursary to remove. Reload the page to see the latest.';
  END IF;

  DELETE FROM student_bursaries
  WHERE source = 'group'
    AND student_id IN (SELECT student_id FROM payment_group_members WHERE group_id = p_group);
END;
$$;

-- ---------------------------------------------------------------------------
-- Replaced from 002: group membership now carries the group's bursary with it.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION add_payment_group_member(p_school UUID, p_group UUID, p_student UUID, p_staff UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF NOT EXISTS (SELECT 1 FROM payment_groups WHERE id = p_group AND school_id = p_school) THEN
    RAISE EXCEPTION 'This group no longer exists.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM students WHERE id = p_student AND school_id = p_school AND status = 'active') THEN
    RAISE EXCEPTION 'This student cannot be added because they are not an active student.';
  END IF;
  BEGIN
    INSERT INTO payment_group_members (group_id, student_id, added_by)
    VALUES (p_group, p_student, p_staff);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'This student is already in a group. Remove them from that group first.';
  END;

  -- The group's bursary, unless the student has their own.
  IF EXISTS (SELECT 1 FROM payment_group_bursary WHERE group_id = p_group) THEN
    INSERT INTO student_bursaries (student_id, bursary_type_id, assigned_by, source)
    SELECT p_student, gb.bursary_type_id, p_staff, 'group'
    FROM payment_group_bursary gb
    WHERE gb.group_id = p_group
    ON CONFLICT (student_id) DO UPDATE SET
      bursary_type_id = EXCLUDED.bursary_type_id,
      assigned_by = EXCLUDED.assigned_by,
      assigned_at = now()
    WHERE student_bursaries.source = 'group';

    PERFORM copy_bursaries_to_current_term(p_school, ARRAY[p_student]);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION remove_payment_group_member(p_school UUID, p_group UUID, p_student UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  DELETE FROM payment_group_members m
  USING payment_groups g
  WHERE m.group_id = g.id AND g.id = p_group AND g.school_id = p_school AND m.student_id = p_student;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This student is no longer in this group.';
  END IF;

  -- The group's bursary stops from the next term. A bursary of their own stays.
  DELETE FROM student_bursaries WHERE student_id = p_student AND source = 'group';
END;
$$;

CREATE OR REPLACE FUNCTION delete_payment_group(p_school UUID, p_group UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  IF NOT EXISTS (SELECT 1 FROM payment_groups WHERE id = p_group AND school_id = p_school) THEN
    RAISE EXCEPTION 'This group no longer exists.';
  END IF;

  DELETE FROM student_bursaries
  WHERE source = 'group'
    AND student_id IN (SELECT student_id FROM payment_group_members WHERE group_id = p_group);
  DELETE FROM payment_groups WHERE id = p_group AND school_id = p_school;
END;
$$;

-- ---------------------------------------------------------------------------
-- Replaced from 003: a term that becomes current starts with everyone's bursary as it
-- is now. A term that was current before keeps the copies it already has.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_current_period(p_school UUID, p_session UUID, p_term UUID)
RETURNS VOID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_start DATE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  SELECT se.start_date INTO v_start
  FROM academic_sessions se JOIN terms t ON t.session_id = se.id
  WHERE se.id = p_session AND t.id = p_term AND se.school_id = p_school;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Choose a session and one of its terms.';
  END IF;

  -- Clear first: the unique indexes allow only one current row at any moment.
  UPDATE terms t SET is_current = false
  FROM academic_sessions se
  WHERE t.session_id = se.id AND se.school_id = p_school AND t.is_current;
  UPDATE academic_sessions SET is_current = false WHERE school_id = p_school AND is_current;

  UPDATE academic_sessions
  SET is_current = (id = p_session),
      status = CASE WHEN id = p_session THEN 'current' WHEN start_date < v_start THEN 'completed' ELSE 'upcoming' END
  WHERE school_id = p_school;
  UPDATE terms SET is_current = true WHERE id = p_term;

  INSERT INTO term_bursaries (student_id, session_id, term_id, bursary_type_id, name, discount_mode, discount_value, applies_to, applicable_fee_items)
  SELECT sb.student_id, p_session, p_term, bt.id, bt.name, bt.discount_mode, bt.discount_value, bt.applies_to, bt.applicable_fee_items
  FROM student_bursaries sb
  JOIN bursary_types bt ON bt.id = sb.bursary_type_id
  WHERE bt.school_id = p_school
  ON CONFLICT (student_id, term_id) DO NOTHING;
END;
$$;

-- ---------------------------------------------------------------------------
-- Replaced from 003 and 002: payments now record the bill they were checked against.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION record_payment(
  p_school UUID,
  p_student UUID,
  p_amount NUMERIC,
  p_method TEXT,
  p_date DATE,
  p_transaction_reference TEXT,
  p_notes TEXT,
  p_staff UUID,
  p_request_id UUID
)
RETURNS UUID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_period RECORD;
  v_balance RECORD;
  v_existing UUID;
  v_id UUID;
  v_today DATE := (now() AT TIME ZONE 'Africa/Lagos')::DATE;
BEGIN
  -- The same lock as record_group_payment: keeps receipt numbers unique and stops two
  -- people spending the same outstanding balance at the same moment.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  SELECT id INTO v_existing FROM payments WHERE request_id = p_request_id AND school_id = p_school;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_period FROM current_school_period(p_school);
  IF v_period.session_id IS NULL THEN
    RAISE EXCEPTION 'No current session and term are set, so this payment cannot be recorded.';
  END IF;

  IF p_method NOT IN ('bank_transfer', 'bank_deposit') THEN
    RAISE EXCEPTION 'Choose bank transfer or bank deposit.';
  END IF;
  IF p_date IS NULL OR p_date > v_today THEN
    RAISE EXCEPTION 'The payment date cannot be in the future.';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount <> round(p_amount, 2) THEN
    RAISE EXCEPTION 'Enter the amount received.';
  END IF;

  PERFORM 1 FROM students WHERE id = p_student AND school_id = p_school FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This student could not be found. Search for them again.';
  END IF;

  SELECT * INTO v_balance
  FROM term_student_balances(p_school, v_period.session_id, v_period.term_id) b
  WHERE b.student_id = p_student;

  IF v_balance.class_name IS NULL THEN
    RAISE EXCEPTION '% is not in a class this session, so no fees are due.', v_balance.student_name;
  END IF;
  IF v_balance.outstanding <= 0 THEN
    RAISE EXCEPTION '% has nothing left to pay this term.', v_balance.student_name;
  END IF;
  IF p_amount > v_balance.outstanding THEN
    RAISE EXCEPTION '% only owes % this term. Check the amount and try again.', v_balance.student_name, money_text(v_balance.outstanding);
  END IF;

  INSERT INTO payments (
    school_id, student_id, session_id, term_id, receipt_number, amount,
    payment_method, payment_date, transaction_reference, notes, recorded_by, request_id,
    original_fees, bursary_name, bursary_discount, discounted_fees
  ) VALUES (
    p_school, p_student, v_period.session_id, v_period.term_id, generate_receipt_number(p_school), p_amount,
    p_method, p_date, NULLIF(btrim(p_transaction_reference), ''), NULLIF(btrim(p_notes), ''), p_staff, p_request_id,
    v_balance.standard_fees, v_balance.bursary_name, v_balance.bursary_discount, v_balance.fees
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION record_group_payment(
  p_school UUID,
  p_group UUID,
  p_total NUMERIC,
  p_method TEXT,
  p_date DATE,
  p_transaction_reference TEXT,
  p_notes TEXT,
  p_staff UUID,
  p_request_id UUID,
  p_allocations JSONB
)
RETURNS UUID LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_group payment_groups;
  v_period RECORD;
  v_existing UUID;
  v_id UUID;
  v_prefix TEXT;
  v_year TEXT;
  v_next INTEGER;
  v_sum NUMERIC := 0;
  v_alloc RECORD;
  v_balance RECORD;
  v_receipt TEXT;
  v_payment UUID;
  v_today DATE := (now() AT TIME ZONE 'Africa/Lagos')::DATE;
BEGIN
  -- One group payment at a time per school: keeps receipt numbers unique and stops
  -- two people spending the same outstanding balance at the same moment.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_school::TEXT, 0));

  SELECT id INTO v_existing FROM group_payments WHERE request_id = p_request_id AND school_id = p_school;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_group FROM payment_groups WHERE id = p_group AND school_id = p_school;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This group no longer exists.';
  END IF;

  SELECT * INTO v_period FROM current_school_period(p_school);
  IF v_period.session_id IS NULL THEN
    RAISE EXCEPTION 'No current session and term are set, so this payment cannot be recorded.';
  END IF;

  IF p_method NOT IN ('bank_transfer', 'bank_deposit') THEN
    RAISE EXCEPTION 'Choose bank transfer or bank deposit.';
  END IF;
  IF p_date IS NULL OR p_date > v_today THEN
    RAISE EXCEPTION 'The payment date cannot be in the future.';
  END IF;
  IF p_total IS NULL OR p_total <= 0 OR p_total <> round(p_total, 2) THEN
    RAISE EXCEPTION 'Enter the total amount received.';
  END IF;

  -- Lock in student order so concurrent work cannot deadlock.
  PERFORM 1 FROM students
  WHERE id IN (SELECT (a->>'student_id')::UUID FROM jsonb_array_elements(p_allocations) a)
  ORDER BY id FOR UPDATE;

  SELECT receipt_prefix INTO v_prefix FROM schools WHERE id = p_school;
  v_year := EXTRACT(YEAR FROM v_today)::TEXT;
  SELECT COALESCE(MAX(CAST(SUBSTRING(reference_number FROM LENGTH(v_prefix) + 11) AS INTEGER)), 0) + 1
  INTO v_next
  FROM group_payments
  WHERE school_id = p_school AND reference_number LIKE v_prefix || '-GRP-' || v_year || '-%';

  INSERT INTO group_payments (
    school_id, group_id, group_name, session_id, term_id, reference_number, total_amount,
    payment_method, payment_date, transaction_reference, notes, recorded_by, request_id
  ) VALUES (
    p_school, p_group, v_group.name, v_period.session_id, v_period.term_id,
    v_prefix || '-GRP-' || v_year || '-' || LPAD(v_next::TEXT, 4, '0'), p_total,
    p_method, p_date, NULLIF(btrim(p_transaction_reference), ''), NULLIF(btrim(p_notes), ''), p_staff, p_request_id
  ) RETURNING id INTO v_id;

  FOR v_alloc IN
    SELECT (a->>'student_id')::UUID AS student_id, (a->>'amount')::NUMERIC AS amount
    FROM jsonb_array_elements(p_allocations) a
  LOOP
    IF v_alloc.amount IS NULL OR v_alloc.amount < 0 OR v_alloc.amount <> round(v_alloc.amount, 2) THEN
      RAISE EXCEPTION 'Each student''s amount must be a valid amount of money.';
    END IF;
    CONTINUE WHEN v_alloc.amount = 0;

    IF NOT EXISTS (SELECT 1 FROM payment_group_members WHERE group_id = p_group AND student_id = v_alloc.student_id) THEN
      RAISE EXCEPTION 'A student on this payment is no longer in the group. Reload the page and try again.';
    END IF;
    IF EXISTS (SELECT 1 FROM group_payment_allocations WHERE group_payment_id = v_id AND student_id = v_alloc.student_id) THEN
      RAISE EXCEPTION 'A student appears twice on this payment. Reload the page and try again.';
    END IF;

    SELECT * INTO v_balance
    FROM term_student_balances(p_school, v_period.session_id, v_period.term_id) b
    WHERE b.student_id = v_alloc.student_id;

    IF v_alloc.amount > v_balance.outstanding THEN
      RAISE EXCEPTION '% owes less than the amount entered. Reload the page and check the balances.', v_balance.student_name;
    END IF;

    v_receipt := generate_receipt_number(p_school);
    INSERT INTO payments (
      school_id, student_id, session_id, term_id, receipt_number, amount,
      payment_method, payment_date, transaction_reference, notes, recorded_by,
      original_fees, bursary_name, bursary_discount, discounted_fees
    ) VALUES (
      p_school, v_alloc.student_id, v_period.session_id, v_period.term_id, v_receipt, v_alloc.amount,
      p_method, p_date, NULLIF(btrim(p_transaction_reference), ''), 'Group payment ' || v_group.name, p_staff,
      v_balance.standard_fees, v_balance.bursary_name, v_balance.bursary_discount, v_balance.fees
    ) RETURNING id INTO v_payment;

    INSERT INTO group_payment_allocations (
      group_payment_id, payment_id, student_id, student_name, class_name, amount, balance_before, balance_after
    ) VALUES (
      v_id, v_payment, v_alloc.student_id, v_balance.student_name, v_balance.class_name, v_alloc.amount,
      v_balance.outstanding, v_balance.outstanding - v_alloc.amount
    );

    v_sum := v_sum + v_alloc.amount;
  END LOOP;

  IF v_sum <> p_total THEN
    RAISE EXCEPTION 'The students'' amounts must add up to the total amount received.';
  END IF;

  RETURN v_id;
END;
$$;

-- Supabase grants new functions to anon and authenticated by default, so take that back.
-- term_student_balances was dropped and recreated above, so it needs this again too.
DO $$
DECLARE
  fn TEXT;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'term_student_balances(uuid, uuid, uuid)',
    'copy_bursaries_to_current_term(uuid, uuid[])',
    'student_list_rows(uuid, uuid, uuid)',
    'payment_list_rows(uuid)',
    'list_bursary_types(uuid)',
    'save_bursary_type(uuid, uuid, text, text, numeric, text, uuid[], text, uuid)',
    'delete_bursary_type(uuid, uuid)',
    'assign_student_bursary(uuid, uuid, uuid, uuid)',
    'remove_student_bursary(uuid, uuid, uuid)',
    'set_group_bursary(uuid, uuid, uuid, uuid)',
    'remove_group_bursary(uuid, uuid)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END;
$$;

-- Tell PostgREST about the new tables, columns and functions straight away.
NOTIFY pgrst, 'reload schema';
