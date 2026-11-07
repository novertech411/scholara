-- Seed for an empty database after 001_initial_schema.sql.
-- The six named students, their guardians, this term's bills, and every payment
-- match lib/data/students.ts, lib/data/payments.ts, lib/data/fee-adjustments.ts,
-- and lib/data/fee-structure.ts. Run once. The block rolls back if a total differs.

DO $$
DECLARE
  v_school uuid;
  v_grace uuid;
  v_session uuid;
  v_term uuid;
  v_class uuid;
  v_student uuid;
  v_guardian uuid;
  v_staff uuid;
  v_chinedu uuid;
  v_amara uuid;
  v_class_name text;
  v_base numeric[];
  v_cat_ids uuid[];
  v_scale numeric;
  v_amount numeric;
  v_session_name text;
  v_session_id uuid;
  v_term_id uuid;
  i integer;
  rec record;
  v_mismatch text;
BEGIN
  INSERT INTO schools (name, receipt_prefix)
  VALUES ('Northbridge Preparatory School', 'NPS')
  RETURNING id INTO v_school;

  INSERT INTO staff (school_id, first_name, last_name, email, role)
  VALUES (v_school, 'Grace', 'Adebayo', 'grace.adebayo@example.com', 'accountant')
  RETURNING id INTO v_grace;

  INSERT INTO staff (school_id, first_name, last_name, email, role)
  VALUES (v_school, 'Tunde', 'Okonkwo', 'tunde.okonkwo@example.com', 'administrator');

  -- payments.ts records two current-term receipts under Amina Kabir.
  INSERT INTO staff (school_id, first_name, last_name, email, role)
  VALUES (v_school, 'Amina', 'Kabir', 'amina.kabir@example.com', 'accountant');

  INSERT INTO academic_sessions (school_id, name, start_date, end_date, is_current, status)
  VALUES
    (v_school, '2025/2026', '2025-09-01', '2026-07-31', false, 'completed'),
    (v_school, '2026/2027', '2026-09-01', '2027-07-31', true, 'current'),
    (v_school, '2027/2028', '2027-09-01', '2028-07-31', false, 'upcoming');

  INSERT INTO terms (session_id, name, start_date, end_date, is_current)
  SELECT s.id, t.name, t.start_date, t.end_date, t.is_current
  FROM (VALUES
    ('2025/2026', 'First Term',  DATE '2025-09-15', DATE '2025-12-12', false),
    ('2025/2026', 'Second Term', DATE '2026-01-05', DATE '2026-04-03', false),
    ('2025/2026', 'Third Term',  DATE '2026-04-20', DATE '2026-07-24', false),
    ('2026/2027', 'First Term',  DATE '2026-09-14', DATE '2026-12-11', true),
    ('2026/2027', 'Second Term', DATE '2027-01-11', DATE '2027-04-01', false),
    ('2026/2027', 'Third Term',  DATE '2027-04-19', DATE '2027-07-23', false),
    ('2027/2028', 'First Term',  DATE '2027-09-13', DATE '2027-12-10', false),
    ('2027/2028', 'Second Term', DATE '2028-01-10', DATE '2028-04-06', false),
    ('2027/2028', 'Third Term',  DATE '2028-04-24', DATE '2028-07-20', false)
  ) AS t(session_name, name, start_date, end_date, is_current)
  JOIN academic_sessions s ON s.school_id = v_school AND s.name = t.session_name;

  INSERT INTO classes (school_id, name, short_code, level, sort_order)
  VALUES
    (v_school, 'Primary 1', 'P1', 'primary', 1),
    (v_school, 'Primary 2', 'P2', 'primary', 2),
    (v_school, 'Primary 3', 'P3', 'primary', 3),
    (v_school, 'Primary 4', 'P4', 'primary', 4),
    (v_school, 'Primary 5', 'P5', 'primary', 5),
    (v_school, 'Primary 6', 'P6', 'primary', 6),
    (v_school, 'JSS 1', 'JSS1', 'junior_secondary', 7),
    (v_school, 'JSS 2', 'JSS2', 'junior_secondary', 8),
    (v_school, 'JSS 3', 'JSS3', 'junior_secondary', 9);

  INSERT INTO fee_categories (school_id, name, description, is_active)
  VALUES
    (v_school, 'Tuition Fee', 'Charged every term', true),
    (v_school, 'Development Levy', 'Annual school development contribution', true),
    (v_school, 'Examination Fee', 'Assessment and examination charges', true),
    (v_school, 'ICT Fee', 'Technology and digital learning', true),
    (v_school, 'Sports Fee', 'Sports and activities', true),
    (v_school, 'Laboratory Fee', 'Science practicals', false),
    (v_school, 'Library Fee', 'Library access and resources', true),
    (v_school, 'Uniform Fee', 'School uniform and supplies', false);

  -- Same order as assignedFeeCategories: the first five active categories.
  SELECT ARRAY(
    SELECT id FROM fee_categories
    WHERE school_id = v_school
      AND name IN ('Tuition Fee', 'Development Levy', 'Examination Fee', 'ICT Fee', 'Sports Fee')
    ORDER BY CASE name
      WHEN 'Tuition Fee' THEN 1
      WHEN 'Development Levy' THEN 2
      WHEN 'Examination Fee' THEN 3
      WHEN 'ICT Fee' THEN 4
      WHEN 'Sports Fee' THEN 5
    END
  ) INTO v_cat_ids;

  -- classFeeAssignments, scaled like getClassFees. 2025/2026 is 90%, rounded to ₦500.
  -- Zero lines are omitted, matching the app. Library stays active but unassigned.
  FOR v_class_name, v_base IN
    SELECT class_name, amounts
    FROM (VALUES
      ('Primary 1'::text, ARRAY[35000, 15000, 0, 5000, 3000]::numeric[]),
      ('Primary 2', ARRAY[35000, 15000, 0, 5000, 3000]::numeric[]),
      ('Primary 3', ARRAY[38000, 15000, 0, 5000, 3000]::numeric[]),
      ('Primary 4', ARRAY[38000, 15000, 0, 5000, 3000]::numeric[]),
      ('Primary 5', ARRAY[42000, 15000, 3000, 5000, 3000]::numeric[]),
      ('Primary 6', ARRAY[42000, 15000, 4000, 5000, 3000]::numeric[]),
      ('JSS 1', ARRAY[50000, 20000, 0, 10000, 5000]::numeric[]),
      ('JSS 2', ARRAY[50000, 20000, 0, 10000, 5000]::numeric[]),
      ('JSS 3', ARRAY[52000, 20000, 4000, 10000, 5000]::numeric[])
    ) AS fees(class_name, amounts)
  LOOP
    SELECT id INTO STRICT v_class FROM classes WHERE school_id = v_school AND name = v_class_name;
    FOR v_session_name, v_session_id IN
      SELECT name, id FROM academic_sessions WHERE school_id = v_school
    LOOP
      v_scale := CASE WHEN v_session_name = '2025/2026' THEN 0.9 ELSE 1 END;
      FOR v_term_id IN
        SELECT id FROM terms WHERE session_id = v_session_id
      LOOP
        FOR i IN 1..5 LOOP
          v_amount := ROUND((v_base[i] * v_scale) / 500) * 500;
          IF v_amount > 0 THEN
            INSERT INTO fee_assignments (class_id, fee_category_id, session_id, term_id, amount)
            VALUES (v_class, v_cat_ids[i], v_session_id, v_term_id, v_amount);
          END IF;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;

  FOR rec IN
    SELECT *
    FROM (VALUES
      ('NPS/24/001', 'Amara', 'Okafor', 'female', DATE '2024-09-09', 'Chinedu Okafor', 'father', '+234 803 412 7781', 'chinedu.okafor@example.com', '14 Admiralty Way, Lekki Phase 1, Lagos'),
      ('NPS/24/014', 'Yusuf', 'Bello', 'male', DATE '2024-09-09', 'Aisha Bello', 'mother', '+234 806 220 1945', 'aisha.bello@example.com', NULL),
      ('NPS/24/027', 'Chiamaka', 'Eze', 'female', DATE '2024-09-09', 'Ifeanyi Eze', 'father', '+234 802 778 3310', NULL, '7 Ogui Road, Enugu'),
      ('NPS/24/031', 'Daniel', 'Adeyemi', 'male', DATE '2024-09-09', 'Tolu Adeyemi', 'mother', '+234 809 145 6672', 'tolu.adeyemi@example.com', '22 Bode Thomas Street, Surulere, Lagos'),
      ('NPS/24/044', 'Zainab', 'Musa', 'female', DATE '2024-09-09', 'Sani Musa', 'father', '+234 805 903 4418', NULL, NULL),
      ('NPS/24/052', 'Emeka', 'Nwosu', 'male', DATE '2024-09-09', 'Ngozi Nwosu', 'guardian', '+234 807 361 2289', 'ngozi.nwosu@example.com', NULL)
    ) AS students_seed(admission, first_name, last_name, gender, admitted, guardian_name, relationship, phone, email, address)
  LOOP
    INSERT INTO students (school_id, admission_number, first_name, last_name, gender, date_of_admission)
    VALUES (v_school, rec.admission, rec.first_name, rec.last_name, rec.gender, rec.admitted)
    RETURNING id INTO v_student;

    INSERT INTO guardians (school_id, full_name, phone, email, address)
    VALUES (v_school, rec.guardian_name, rec.phone, rec.email, rec.address)
    RETURNING id INTO v_guardian;

    INSERT INTO student_guardians (student_id, guardian_id, relationship, is_primary)
    VALUES (v_student, v_guardian, rec.relationship, true);

    IF rec.admission = 'NPS/24/001' THEN
      v_amara := v_student;
      v_chinedu := v_guardian;
    END IF;
  END LOOP;

  -- Amara's sibling discount names a younger sibling in Primary 3. Same guardian.
  INSERT INTO students (school_id, admission_number, first_name, last_name, gender, date_of_admission)
  VALUES (v_school, 'NPS/24/008', 'Kelechi', 'Okafor', 'male', DATE '2026-09-14')
  RETURNING id INTO v_student;

  INSERT INTO student_guardians (student_id, guardian_id, relationship, is_primary)
  VALUES (v_student, v_chinedu, 'father', true);

  SELECT id INTO STRICT v_class FROM classes WHERE school_id = v_school AND name = 'Primary 3';
  SELECT id INTO STRICT v_session FROM academic_sessions WHERE school_id = v_school AND name = '2026/2027';
  INSERT INTO enrollments (student_id, class_id, session_id, enrollment_date, admission_type, status)
  VALUES (v_student, v_class, v_session, DATE '2026-09-14', 'new', 'active');

  FOR rec IN
    SELECT *
    FROM (VALUES
      ('NPS/24/003', 'Adaeze', 'Nwankwo', 'female', 'Primary 1', DATE '2024-09-09', 'Obinna Nwankwo', 'father', '+234 803 220 1003', 'obinna.nwankwo@example.com'),
      ('NPS/24/005', 'Tobi', 'Adewale', 'male', 'Primary 1', DATE '2024-09-09', 'Funmilayo Adewale', 'mother', '+234 806 220 1005', 'funmilayo.adewale@example.com'),
      ('NPS/24/007', 'Fatima', 'Abdullahi', 'female', 'Primary 2', DATE '2024-09-09', 'Musa Abdullahi', 'father', '+234 802 220 1007', 'musa.abdullahi@example.com'),
      ('NPS/24/009', 'Chidera', 'Okeke', 'female', 'Primary 2', DATE '2024-09-09', 'Uchenna Okeke', 'father', '+234 809 220 1009', 'uchenna.okeke@example.com'),
      ('NPS/24/011', 'Ibrahim', 'Lawal', 'male', 'Primary 2', DATE '2024-09-09', 'Halima Lawal', 'mother', '+234 805 220 1011', 'halima.lawal@example.com'),
      ('NPS/24/013', 'Halima', 'Suleiman', 'female', 'Primary 3', DATE '2024-09-09', 'Aliyu Suleiman', 'father', '+234 807 220 1013', 'aliyu.suleiman@example.com'),
      ('NPS/24/016', 'David', 'Okoro', 'male', 'Primary 4', DATE '2024-09-09', 'Chukwudi Okoro', 'father', '+234 803 220 1016', 'chukwudi.okoro@example.com'),
      ('NPS/24/018', 'Nneka', 'Uche', 'female', 'Primary 4', DATE '2024-09-09', 'Obiora Uche', 'father', '+234 806 220 1018', 'obiora.uche@example.com'),
      ('NPS/24/020', 'Samuel', 'Adebanjo', 'male', 'Primary 4', DATE '2024-09-09', 'Yetunde Adebanjo', 'mother', '+234 802 220 1020', 'yetunde.adebanjo@example.com'),
      ('NPS/24/022', 'Maryam', 'Garba', 'female', 'Primary 5', DATE '2024-09-09', 'Kabiru Garba', 'father', '+234 809 220 1022', 'kabiru.garba@example.com'),
      ('NPS/24/024', 'Chinedu', 'Igwe', 'male', 'Primary 5', DATE '2024-09-09', 'Ada Igwe', 'mother', '+234 805 220 1024', 'ada.igwe@example.com'),
      ('NPS/24/026', 'Blessing', 'Etim', 'female', 'Primary 5', DATE '2024-09-09', 'Effiong Etim', 'father', '+234 807 220 1026', 'effiong.etim@example.com'),
      ('NPS/24/029', 'Oluwaseun', 'Bakare', 'male', 'Primary 6', DATE '2024-09-09', 'Bukola Bakare', 'mother', '+234 803 220 1029', 'bukola.bakare@example.com'),
      ('NPS/24/033', 'Laraba', 'Yusuf', 'female', 'Primary 6', DATE '2024-09-09', 'Tijjani Yusuf', 'father', '+234 806 220 1033', 'tijjani.yusuf@example.com'),
      ('NPS/24/035', 'Kemi', 'Alabi', 'female', 'JSS 1', DATE '2024-09-09', 'Dele Alabi', 'father', '+234 802 220 1035', 'dele.alabi@example.com'),
      ('NPS/24/037', 'Peter', 'Nwankwo', 'male', 'JSS 1', DATE '2024-09-09', 'Nkiru Nwankwo', 'mother', '+234 809 220 1037', 'nkiru.nwankwo@example.com'),
      ('NPS/24/039', 'Chioma', 'Dike', 'female', 'JSS 1', DATE '2024-09-09', 'Chuka Dike', 'father', '+234 805 220 1039', 'chuka.dike@example.com'),
      ('NPS/24/041', 'Abdullahi', 'Danjuma', 'male', 'JSS 2', DATE '2024-09-09', 'Hauwa Danjuma', 'mother', '+234 807 220 1041', 'hauwa.danjuma@example.com'),
      ('NPS/24/043', 'Funke', 'Oladipo', 'female', 'JSS 2', DATE '2024-09-09', 'Wale Oladipo', 'father', '+234 803 220 1043', 'wale.oladipo@example.com'),
      ('NPS/24/046', 'Idris', 'Salisu', 'male', 'JSS 2', DATE '2024-09-09', 'Amina Salisu', 'mother', '+234 806 220 1046', 'amina.salisu@example.com'),
      ('NPS/24/048', 'Ruth', 'Obi', 'female', 'JSS 3', DATE '2024-09-09', 'Chike Obi', 'father', '+234 802 220 1048', 'chike.obi@example.com'),
      ('NPS/24/050', 'Michael', 'Adeleke', 'male', 'JSS 3', DATE '2024-09-09', 'Sade Adeleke', 'mother', '+234 809 220 1050', 'sade.adeleke@example.com'),
      ('NPS/24/054', 'Aisha', 'Mohammed', 'female', 'JSS 3', DATE '2024-09-09', 'Ibrahim Mohammed', 'father', '+234 805 220 1054', 'ibrahim.mohammed@example.com')
    ) AS more(admission, first_name, last_name, gender, class_name, admitted, guardian_name, relationship, phone, email)
  LOOP
    INSERT INTO students (school_id, admission_number, first_name, last_name, gender, date_of_admission)
    VALUES (v_school, rec.admission, rec.first_name, rec.last_name, rec.gender, rec.admitted)
    RETURNING id INTO v_student;

    INSERT INTO guardians (school_id, full_name, phone, email)
    VALUES (v_school, rec.guardian_name, rec.phone, rec.email)
    RETURNING id INTO v_guardian;

    INSERT INTO student_guardians (student_id, guardian_id, relationship, is_primary)
    VALUES (v_student, v_guardian, rec.relationship, true);

    SELECT id INTO STRICT v_class FROM classes WHERE school_id = v_school AND name = rec.class_name;
    INSERT INTO enrollments (student_id, class_id, session_id, enrollment_date, admission_type, status)
    VALUES (v_student, v_class, v_session, rec.admitted, 'new', 'active');
  END LOOP;

  FOR rec IN
    SELECT *
    FROM (VALUES
      ('NPS/24/001', '2026/2027', 'JSS 2', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/001', '2025/2026', 'JSS 1', 'completed', 'new', DATE '2025-09-15'),
      ('NPS/24/014', '2026/2027', 'Primary 5', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/014', '2025/2026', 'Primary 4', 'completed', 'new', DATE '2025-09-15'),
      ('NPS/24/027', '2026/2027', 'JSS 1', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/027', '2025/2026', 'Primary 6', 'completed', 'new', DATE '2025-09-15'),
      ('NPS/24/031', '2026/2027', 'Primary 3', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/031', '2025/2026', 'Primary 2', 'completed', 'new', DATE '2025-09-15'),
      ('NPS/24/044', '2026/2027', 'JSS 3', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/044', '2025/2026', 'JSS 2', 'completed', 'new', DATE '2025-09-15'),
      ('NPS/24/052', '2026/2027', 'Primary 6', 'active', 'promoted', DATE '2026-09-14'),
      ('NPS/24/052', '2025/2026', 'Primary 5', 'completed', 'new', DATE '2025-09-15')
    ) AS enrolled(admission, session_name, class_name, status, admission_type, enrolled_on)
  LOOP
    INSERT INTO enrollments (student_id, class_id, session_id, enrollment_date, admission_type, status)
    SELECT st.id, c.id, s.id, rec.enrolled_on, rec.admission_type, rec.status
    FROM students st
    JOIN classes c ON c.school_id = v_school AND c.name = rec.class_name
    JOIN academic_sessions s ON s.school_id = v_school AND s.name = rec.session_name
    WHERE st.school_id = v_school AND st.admission_number = rec.admission;
  END LOOP;

  INSERT INTO fee_adjustments (student_id, fee_category_id, session_id, term_id, adjustment_type, amount, reason, created_by)
  SELECT v_amara, fc.id, s.id, t.id, 'sibling_discount', 10000, 'Younger sibling enrolled in Primary 3', v_grace
  FROM fee_categories fc
  JOIN academic_sessions s ON s.school_id = v_school AND s.name = '2026/2027'
  JOIN terms t ON t.session_id = s.id AND t.name = 'First Term'
  WHERE fc.school_id = v_school AND fc.name = 'Development Levy';

  FOR rec IN
    SELECT *
    FROM (VALUES
      ('NPS-2026-0084', 'NPS/24/001', '2026/2027', 'First Term', 65000::numeric, 'bank_transfer', DATE '2026-09-18', 'TRF-001', 'grace'),
      ('NPS-2026-0083', 'NPS/24/014', '2026/2027', 'First Term', 40000, 'bank_deposit', DATE '2026-09-18', 'DEP-114', 'grace'),
      ('NPS-2026-0082', 'NPS/24/044', '2026/2027', 'First Term', 75000, 'bank_transfer', DATE '2026-09-17', 'TRF-002', 'amina'),
      ('NPS-2026-0081', 'NPS/24/052', '2026/2027', 'First Term', 45000, 'bank_deposit', DATE '2026-09-16', 'DEP-109', 'grace'),
      ('NPS-2026-0080', 'NPS/24/031', '2026/2027', 'First Term', 61000, 'bank_transfer', DATE '2026-09-10', 'TRF-003', 'amina'),
      ('NPS-2026-0079', 'NPS/24/014', '2026/2027', 'First Term', 20000, 'bank_deposit', DATE '2026-09-08', 'DEP-101', 'grace'),
      ('NPS-2025-0010', 'NPS/24/001', '2025/2026', 'First Term', 76500, 'bank_transfer', DATE '2025-09-16', 'TRF-250010', 'grace'),
      ('NPS-2025-0011', 'NPS/24/001', '2025/2026', 'Second Term', 76500, 'bank_deposit', DATE '2026-01-14', 'DEP-250011', 'grace'),
      ('NPS-2025-0012', 'NPS/24/001', '2025/2026', 'Third Term', 76500, 'bank_transfer', DATE '2026-04-22', 'TRF-250012', 'grace'),
      ('NPS-2025-0020', 'NPS/24/014', '2025/2026', 'First Term', 54500, 'bank_transfer', DATE '2025-09-16', 'TRF-250020', 'grace'),
      ('NPS-2025-0021', 'NPS/24/014', '2025/2026', 'Second Term', 54500, 'bank_deposit', DATE '2026-01-14', 'DEP-250021', 'grace'),
      ('NPS-2025-0022', 'NPS/24/014', '2025/2026', 'Third Term', 54500, 'bank_transfer', DATE '2026-04-22', 'TRF-250022', 'grace'),
      ('NPS-2025-0030', 'NPS/24/027', '2025/2026', 'First Term', 62000, 'bank_transfer', DATE '2025-09-16', 'TRF-250030', 'grace'),
      ('NPS-2025-0031', 'NPS/24/027', '2025/2026', 'Second Term', 62000, 'bank_deposit', DATE '2026-01-14', 'DEP-250031', 'grace'),
      ('NPS-2025-0032', 'NPS/24/027', '2025/2026', 'Third Term', 42000, 'bank_transfer', DATE '2026-04-22', 'TRF-250032', 'grace'),
      ('NPS-2025-0040', 'NPS/24/031', '2025/2026', 'First Term', 52000, 'bank_transfer', DATE '2025-09-16', 'TRF-250040', 'grace'),
      ('NPS-2025-0041', 'NPS/24/031', '2025/2026', 'Second Term', 52000, 'bank_deposit', DATE '2026-01-14', 'DEP-250041', 'grace'),
      ('NPS-2025-0042', 'NPS/24/031', '2025/2026', 'Third Term', 52000, 'bank_transfer', DATE '2026-04-22', 'TRF-250042', 'grace'),
      ('NPS-2025-0050', 'NPS/24/044', '2025/2026', 'First Term', 76500, 'bank_transfer', DATE '2025-09-16', 'TRF-250050', 'grace'),
      ('NPS-2025-0051', 'NPS/24/044', '2025/2026', 'Second Term', 76500, 'bank_deposit', DATE '2026-01-14', 'DEP-250051', 'grace'),
      ('NPS-2025-0052', 'NPS/24/044', '2025/2026', 'Third Term', 76500, 'bank_transfer', DATE '2026-04-22', 'TRF-250052', 'grace'),
      ('NPS-2025-0060', 'NPS/24/052', '2025/2026', 'First Term', 61000, 'bank_transfer', DATE '2025-09-16', 'TRF-250060', 'grace'),
      ('NPS-2025-0061', 'NPS/24/052', '2025/2026', 'Second Term', 61000, 'bank_deposit', DATE '2026-01-14', 'DEP-250061', 'grace'),
      ('NPS-2025-0062', 'NPS/24/052', '2025/2026', 'Third Term', 46000, 'bank_transfer', DATE '2026-04-22', 'TRF-250062', 'grace')
    ) AS paid(receipt, admission, session_name, term_name, amount, method, paid_on, reference, recorder)
  LOOP
    SELECT id INTO STRICT v_student FROM students WHERE school_id = v_school AND admission_number = rec.admission;
    SELECT id INTO STRICT v_session FROM academic_sessions WHERE school_id = v_school AND name = rec.session_name;
    SELECT id INTO STRICT v_term FROM terms WHERE session_id = v_session AND name = rec.term_name;
    SELECT id INTO STRICT v_staff FROM staff
    WHERE school_id = v_school
      AND first_name = CASE rec.recorder WHEN 'amina' THEN 'Amina' ELSE 'Grace' END
      AND last_name = CASE rec.recorder WHEN 'amina' THEN 'Kabir' ELSE 'Adebayo' END;

    INSERT INTO payments (
      school_id, student_id, session_id, term_id, receipt_number, amount,
      payment_method, payment_date, transaction_reference, recorded_by
    ) VALUES (
      v_school, v_student, v_session, v_term, rec.receipt, rec.amount,
      rec.method, rec.paid_on, rec.reference, v_staff
    );
  END LOOP;

  IF (SELECT COUNT(*) FROM students WHERE school_id = v_school) <> 30 THEN
    RAISE EXCEPTION 'Expected 30 students, found %', (SELECT COUNT(*) FROM students);
  END IF;

  IF (SELECT COUNT(*) FROM student_guardians WHERE guardian_id = v_chinedu) <> 2 THEN
    RAISE EXCEPTION 'Chinedu Okafor should be the guardian for Amara and Kelechi';
  END IF;

  IF (SELECT COUNT(*) FROM payments) <> 24 THEN
    RAISE EXCEPTION 'Expected 24 payments, found %', (SELECT COUNT(*) FROM payments);
  END IF;

  IF (SELECT COUNT(*) FROM fee_assignments) <> 351 THEN
    RAISE EXCEPTION 'Expected 351 fee assignments, found %', (SELECT COUNT(*) FROM fee_assignments);
  END IF;

  WITH actual AS (
    SELECT c.name AS class_name, s.name AS session_name, t.name AS term_name, SUM(fa.amount) AS amount
    FROM fee_assignments fa
    JOIN classes c ON c.id = fa.class_id
    JOIN terms t ON t.id = fa.term_id
    JOIN academic_sessions s ON s.id = fa.session_id
    GROUP BY c.name, s.name, t.name
  ),
  expected(class_name, session_name, amount) AS (
    VALUES
      ('Primary 1', '2026/2027', 58000::numeric),
      ('Primary 2', '2026/2027', 58000),
      ('Primary 3', '2026/2027', 61000),
      ('Primary 4', '2026/2027', 61000),
      ('Primary 5', '2026/2027', 68000),
      ('Primary 6', '2026/2027', 69000),
      ('JSS 1', '2026/2027', 85000),
      ('JSS 2', '2026/2027', 85000),
      ('JSS 3', '2026/2027', 91000),
      ('Primary 1', '2027/2028', 58000),
      ('Primary 2', '2027/2028', 58000),
      ('Primary 3', '2027/2028', 61000),
      ('Primary 4', '2027/2028', 61000),
      ('Primary 5', '2027/2028', 68000),
      ('Primary 6', '2027/2028', 69000),
      ('JSS 1', '2027/2028', 85000),
      ('JSS 2', '2027/2028', 85000),
      ('JSS 3', '2027/2028', 91000),
      ('Primary 1', '2025/2026', 52000),
      ('Primary 2', '2025/2026', 52000),
      ('Primary 3', '2025/2026', 54500),
      ('Primary 4', '2025/2026', 54500),
      ('Primary 5', '2025/2026', 61000),
      ('Primary 6', '2025/2026', 62000),
      ('JSS 1', '2025/2026', 76500),
      ('JSS 2', '2025/2026', 76500),
      ('JSS 3', '2025/2026', 82000)
  )
  SELECT string_agg(a.class_name || ' ' || a.session_name || ' ' || a.term_name || '=' || a.amount, ', ')
  INTO v_mismatch
  FROM actual a
  JOIN expected e ON e.class_name = a.class_name AND e.session_name = a.session_name
  WHERE a.amount <> e.amount;

  IF v_mismatch IS NOT NULL THEN
    RAISE EXCEPTION 'Class fee totals do not match getClassFees: %', v_mismatch;
  END IF;

  WITH bills AS (
    SELECT st.admission_number, s.name AS session_name, t.name AS term_name,
      COALESCE(SUM(fa.amount), 0) - COALESCE((
        SELECT SUM(adj.amount) FROM fee_adjustments adj
        WHERE adj.student_id = st.id AND adj.term_id = t.id
      ), 0) AS fees,
      COALESCE((
        SELECT SUM(p.amount) FROM payments p
        WHERE p.student_id = st.id AND p.term_id = t.id
      ), 0) AS paid
    FROM students st
    JOIN enrollments e ON e.student_id = st.id
    JOIN academic_sessions s ON s.id = e.session_id
    JOIN terms t ON t.session_id = s.id
    LEFT JOIN fee_assignments fa ON fa.class_id = e.class_id AND fa.term_id = t.id
    WHERE st.admission_number IN ('NPS/24/001', 'NPS/24/014', 'NPS/24/027', 'NPS/24/031', 'NPS/24/044', 'NPS/24/052')
      AND NOT (s.name = '2026/2027' AND t.name <> 'First Term')
      AND s.name <> '2027/2028'
    GROUP BY st.id, st.admission_number, s.name, t.id, t.name
  ),
  expected(admission_number, session_name, term_name, fees, paid) AS (
    VALUES
      ('NPS/24/001', '2026/2027', 'First Term', 75000::numeric, 65000::numeric),
      ('NPS/24/014', '2026/2027', 'First Term', 68000, 60000),
      ('NPS/24/027', '2026/2027', 'First Term', 85000, 0),
      ('NPS/24/031', '2026/2027', 'First Term', 61000, 61000),
      ('NPS/24/044', '2026/2027', 'First Term', 91000, 75000),
      ('NPS/24/052', '2026/2027', 'First Term', 69000, 45000),
      ('NPS/24/001', '2025/2026', 'First Term', 76500, 76500),
      ('NPS/24/001', '2025/2026', 'Second Term', 76500, 76500),
      ('NPS/24/001', '2025/2026', 'Third Term', 76500, 76500),
      ('NPS/24/014', '2025/2026', 'First Term', 54500, 54500),
      ('NPS/24/014', '2025/2026', 'Second Term', 54500, 54500),
      ('NPS/24/014', '2025/2026', 'Third Term', 54500, 54500),
      ('NPS/24/027', '2025/2026', 'First Term', 62000, 62000),
      ('NPS/24/027', '2025/2026', 'Second Term', 62000, 62000),
      ('NPS/24/027', '2025/2026', 'Third Term', 62000, 42000),
      ('NPS/24/031', '2025/2026', 'First Term', 52000, 52000),
      ('NPS/24/031', '2025/2026', 'Second Term', 52000, 52000),
      ('NPS/24/031', '2025/2026', 'Third Term', 52000, 52000),
      ('NPS/24/044', '2025/2026', 'First Term', 76500, 76500),
      ('NPS/24/044', '2025/2026', 'Second Term', 76500, 76500),
      ('NPS/24/044', '2025/2026', 'Third Term', 76500, 76500),
      ('NPS/24/052', '2025/2026', 'First Term', 61000, 61000),
      ('NPS/24/052', '2025/2026', 'Second Term', 61000, 61000),
      ('NPS/24/052', '2025/2026', 'Third Term', 61000, 46000)
  )
  SELECT string_agg(
    e.admission_number || ' ' || e.session_name || ' ' || e.term_name
      || ' fees ' || COALESCE(b.fees::text, 'missing') || '/' || e.fees
      || ' paid ' || COALESCE(b.paid::text, 'missing') || '/' || e.paid,
    ', '
  )
  INTO v_mismatch
  FROM expected e
  LEFT JOIN bills b
    ON b.admission_number = e.admission_number
   AND b.session_name = e.session_name
   AND b.term_name = e.term_name
  WHERE b.admission_number IS NULL OR b.fees <> e.fees OR b.paid <> e.paid;

  IF v_mismatch IS NOT NULL THEN
    RAISE EXCEPTION 'Named student balances do not match the mock data: %', v_mismatch;
  END IF;

  -- Highest 2026 receipt in the seed is NPS-2026-0084, so the next one is 0085.
  IF generate_receipt_number(v_school) <> (
    'NPS-' || EXTRACT(YEAR FROM CURRENT_DATE)::text || '-' ||
    CASE WHEN EXTRACT(YEAR FROM CURRENT_DATE) = 2026 THEN '0085' ELSE '0001' END
  ) THEN
    RAISE EXCEPTION 'Receipt generator returned %', generate_receipt_number(v_school);
  END IF;
END $$;
