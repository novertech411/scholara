-- Group screens: the group list shows each group's bursary, and a group receipt shows when
-- it was recorded. Run after 004_bursaries.sql. Both replace earlier reads with the same
-- signatures, so their execute grants (service_role only) carry over.

-- Replaces 002's version: adds 'bursary' to each group.
CREATE OR REPLACE FUNCTION list_payment_groups(p_school UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  v_period RECORD;
BEGIN
  SELECT * INTO v_period FROM current_school_period(p_school);
  RETURN jsonb_build_object(
    'period', CASE WHEN v_period.session_id IS NULL THEN NULL
      ELSE jsonb_build_object('session', v_period.session_name, 'term', v_period.term_name) END,
    'groups', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id,
        'name', g.name,
        'description', g.description,
        'member_count', (SELECT COUNT(*) FROM payment_group_members m WHERE m.group_id = g.id),
        'total_outstanding', COALESCE((
          SELECT SUM(b.outstanding)
          FROM payment_group_members m
          JOIN term_student_balances(p_school, v_period.session_id, v_period.term_id) b ON b.student_id = m.student_id
          WHERE m.group_id = g.id
        ), 0),
        'bursary', (
          SELECT jsonb_build_object('type_id', bt.id, 'name', bt.name, 'discount_mode', bt.discount_mode,
            'discount_value', bt.discount_value, 'color', bt.color, 'source', 'group')
          FROM payment_group_bursary gb JOIN bursary_types bt ON bt.id = gb.bursary_type_id
          WHERE gb.group_id = g.id
        )
      ) ORDER BY lower(g.name), g.id)
      FROM payment_groups g
      WHERE g.school_id = p_school
    ), '[]'::jsonb)
  );
END;
$$;

-- Replaces 002's version: adds 'created_at', the moment the payment was saved.
CREATE OR REPLACE FUNCTION group_payment_receipt(p_school UUID, p_payment UUID)
RETURNS JSONB LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'id', gp.id,
    'group_id', gp.group_id,
    'group_name', gp.group_name,
    'reference_number', gp.reference_number,
    'total_amount', gp.total_amount,
    'payment_method', gp.payment_method,
    'payment_date', gp.payment_date,
    'transaction_reference', gp.transaction_reference,
    'notes', gp.notes,
    'session', s.name,
    'term', t.name,
    'recorded_by_name', btrim(st.first_name || ' ' || st.last_name),
    'created_at', gp.created_at,
    'allocations', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'student_id', a.student_id,
        'student_name', a.student_name,
        'class_name', a.class_name,
        'receipt_number', p.receipt_number,
        'amount', a.amount,
        'balance_before', a.balance_before,
        'balance_after', a.balance_after
      ) ORDER BY a.student_name, a.student_id)
      FROM group_payment_allocations a
      JOIN payments p ON p.id = a.payment_id
      WHERE a.group_payment_id = gp.id
    ), '[]'::jsonb)
  )
  FROM group_payments gp
  JOIN academic_sessions s ON s.id = gp.session_id
  JOIN terms t ON t.id = gp.term_id
  JOIN staff st ON st.id = gp.recorded_by
  WHERE gp.id = p_payment AND gp.school_id = p_school
$$;

NOTIFY pgrst, 'reload schema';
