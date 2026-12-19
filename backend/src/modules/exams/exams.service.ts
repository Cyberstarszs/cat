import { pool } from '../../db/connection.js';
import { AppError } from '../../lib/errors.js';
import { logAudit } from '../audit/audit.service.js';

export interface ExamInput {
  code: string;
  title: string;
  description?: string | null;
  duration_minutes: number;
  question_count: number;
  passing_score: number;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  max_attempts_per_student?: number;
  allow_review?: boolean;
  status?: 'draft' | 'active' | 'archived';
  year?: string | number;
}

export interface ExamRuleInput {
  category_id: string;
  difficulty?: number | null; // 1-3 or null for any
  question_count: number;
  selected_question_ids?: string[] | null;
}

/**
 * INV-10: Cek apakah konfigurasi ujian terkunci karena sudah ada sesi yang dipublikasikan atau ada percobaan.
 */
export async function assertExamNotLocked(examId: string): Promise<void> {
  const query = `
    SELECT COUNT(*) AS count
    FROM exam_sessions s
    WHERE s.exam_id = $1 AND (
      s.status = 'published' OR 
      EXISTS (
        SELECT 1 FROM session_enrollments se
        JOIN attempts a ON a.enrollment_id = se.id
        WHERE se.session_id = s.id
      )
    );
  `;
  const { rows } = await pool.query(query, [examId]);
  if (parseInt(rows[0].count, 10) > 0) {
    throw new AppError(
      'CONFIG_LOCKED',
      'Konfigurasi ujian sudah terkunci karena sudah memiliki sesi yang dipublikasikan atau memiliki riwayat ujian.'
    );
  }
}

/**
 * Validasi kecukupan bank soal aktif terhadap aturan komposisi (QUESTION_POOL_INSUFFICIENT)
 */
export async function validateQuestionPoolSufficiency(
  examId: string,
  questionYear?: string | number | null
): Promise<void> {
  // Ambil tahun ujian dari master exams jika tidak ditentukan eksplisit
  let effectiveYear: string | null = questionYear !== undefined && questionYear !== null ? String(questionYear).trim() : null;
  if (!effectiveYear) {
    const examRes = await pool.query('SELECT year FROM exams WHERE id = $1;', [examId]);
    if (examRes.rows.length > 0 && examRes.rows[0].year) {
      effectiveYear = String(examRes.rows[0].year).trim();
    }
  }

  const rulesQuery = `
    SELECT r.id, r.category_id, r.difficulty, r.question_count, r.selected_question_ids, c.name AS category_name
    FROM exam_question_rules r
    JOIN question_categories c ON c.id = r.category_id
    WHERE r.exam_id = $1;
  `;
  const { rows: rules } = await pool.query(rulesQuery, [examId]);

  for (const rule of rules) {
    const poolParams: any[] = [rule.category_id];
    let extraConditions = '';
    if (rule.difficulty !== null && rule.difficulty !== undefined) {
      poolParams.push(rule.difficulty);
      extraConditions += ` AND qv.difficulty = $${poolParams.length}`;
    }
    if (effectiveYear) {
      poolParams.push(effectiveYear);
      extraConditions += ` AND q.year = $${poolParams.length}`;
    }

    let available = 0;

    if (rule.selected_question_ids && Array.isArray(rule.selected_question_ids) && rule.selected_question_ids.length > 0) {
      // Hitung soal manual yang masih aktif & valid, plus sisa stok acak jika manual kurang dari question_count
      const selectedParams: any[] = [rule.selected_question_ids, rule.category_id];
      let selectedYearCond = '';
      if (effectiveYear) {
        selectedParams.push(effectiveYear);
        selectedYearCond = ` AND q.year = $${selectedParams.length}`;
      }
      const { rows: validSelectedRows } = await pool.query(
        `SELECT q.id
         FROM questions q
         JOIN question_versions qv ON qv.id = q.current_version_id
         WHERE q.id = ANY($1::uuid[])
           AND q.category_id = $2
           AND q.status = 'active'
           AND q.deleted_at IS NULL
           ${selectedYearCond};`,
        selectedParams
      );
      const validSelectedIds = validSelectedRows.map((r: any) => r.id);
      if (validSelectedIds.length >= rule.question_count) {
        available = validSelectedIds.length;
      } else {
        const remParams = [...poolParams, validSelectedIds];
        const excludeSelected = validSelectedIds.length > 0
          ? ` AND q.id <> ALL($${remParams.length}::uuid[])`
          : '';
        const { rows: remRows } = await pool.query(
          `SELECT COUNT(DISTINCT q.id) AS remaining
           FROM questions q
           JOIN question_versions qv ON qv.id = q.current_version_id
           WHERE q.category_id = $1
             AND q.status = 'active'
             AND q.deleted_at IS NULL
             ${extraConditions}
             ${excludeSelected};`,
          validSelectedIds.length > 0 ? remParams : poolParams
        );
        available = validSelectedIds.length + parseInt(remRows[0].remaining, 10);
      }
    } else {
      const poolCheck = `
        SELECT COUNT(DISTINCT q.id) AS available
        FROM questions q
        JOIN question_versions qv ON qv.id = q.current_version_id
        WHERE q.category_id = $1 
          AND q.status = 'active'
          AND q.deleted_at IS NULL
          ${extraConditions};
      `;
      const { rows: poolRows } = await pool.query(poolCheck, poolParams);
      available = parseInt(poolRows[0].available, 10);
    }

    // Validasi ketersediaan stok bank soal sesuai tahun ujian (tanpa fallback lintas tahun)
    if (available < rule.question_count) {
      const yearText = effectiveYear ? ` tahun ${effectiveYear}` : '';
      throw new AppError(
        'QUESTION_POOL_INSUFFICIENT',
        `Bank soal untuk kategori "${rule.category_name}"${rule.difficulty ? ` (tingkat ${rule.difficulty})` : ''}${yearText} tidak mencukupi (dibutuhkan ${rule.question_count}, tersedia ${available}).`
      );
    }
  }
}

export async function createExam(data: ExamInput, actorId: string, ipAddress?: string) {
  const cleanCode = data.code.trim().toUpperCase();

  const dup = await pool.query('SELECT id FROM exams WHERE code = $1;', [cleanCode]);
  if (dup.rows.length > 0) {
    throw new AppError('VALIDATION_FAILED', `Kode ujian "${cleanCode}" sudah digunakan.`);
  }

  const examYear = data.year ? String(data.year).trim() : String(new Date().getFullYear());

  const { rows } = await pool.query(
    `INSERT INTO exams (
      code, title, description, duration_minutes, question_count,
      passing_score, shuffle_questions, shuffle_options,
      max_attempts_per_student, allow_review, status, year, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *;`,
    [
      cleanCode,
      data.title.trim(),
      data.description?.trim() || null,
      data.duration_minutes,
      data.question_count,
      data.passing_score !== undefined ? data.passing_score : 0,
      data.shuffle_questions !== undefined ? data.shuffle_questions : true,
      data.shuffle_options !== undefined ? data.shuffle_options : true,
      data.max_attempts_per_student || 3,
      data.allow_review || false,
      data.status || 'draft',
      examYear,
      actorId,
    ]
  );

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'exams.create',
    entityType: 'exams',
    entityId: rows[0].id,
    afterData: rows[0],
    ipAddress,
  });

  return rows[0];
}

export async function updateExam(
  examId: string,
  data: Partial<ExamInput>,
  actorId: string,
  ipAddress?: string
) {
  const { rows: existingRows } = await pool.query('SELECT * FROM exams WHERE id = $1;', [examId]);
  if (existingRows.length === 0) {
    throw new AppError('NOT_FOUND');
  }
  const current = existingRows[0];

  // Cek apakah konfigurasi terkunci hanya jika benar-benar mengubah parameter inti
  const coreChanged =
    (data.duration_minutes !== undefined && Number(data.duration_minutes) !== Number(current.duration_minutes)) ||
    (data.question_count !== undefined && Number(data.question_count) !== Number(current.question_count)) ||
    (data.passing_score !== undefined && Number(data.passing_score) !== Number(current.passing_score)) ||
    (data.shuffle_questions !== undefined && Boolean(data.shuffle_questions) !== Boolean(current.shuffle_questions)) ||
    (data.shuffle_options !== undefined && Boolean(data.shuffle_options) !== Boolean(current.shuffle_options)) ||
    (data.max_attempts_per_student !== undefined && Number(data.max_attempts_per_student) !== Number(current.max_attempts_per_student));

  if (coreChanged) {
    await assertExamNotLocked(examId);
  }

  const updates: string[] = ['updated_at = now()'];
  const params: any[] = [];
  let idx = 1;

  if (data.title !== undefined) {
    updates.push(`title = $${idx++}`);
    params.push(data.title.trim());
  }
  if (data.description !== undefined) {
    updates.push(`description = $${idx++}`);
    params.push(data.description?.trim() || null);
  }
  if (data.duration_minutes !== undefined) {
    updates.push(`duration_minutes = $${idx++}`);
    params.push(data.duration_minutes);
  }
  if (data.question_count !== undefined) {
    updates.push(`question_count = $${idx++}`);
    params.push(data.question_count);
  }
  if (data.passing_score !== undefined) {
    updates.push(`passing_score = $${idx++}`);
    params.push(data.passing_score);
  }
  if (data.shuffle_questions !== undefined) {
    updates.push(`shuffle_questions = $${idx++}`);
    params.push(data.shuffle_questions);
  }
  if (data.shuffle_options !== undefined) {
    updates.push(`shuffle_options = $${idx++}`);
    params.push(data.shuffle_options);
  }
  if (data.max_attempts_per_student !== undefined) {
    updates.push(`max_attempts_per_student = $${idx++}`);
    params.push(data.max_attempts_per_student);
  }
  if (data.allow_review !== undefined) {
    updates.push(`allow_review = $${idx++}`);
    params.push(data.allow_review);
  }
  if (data.status !== undefined) {
    updates.push(`status = $${idx++}`);
    params.push(data.status);
  }
  if (data.year !== undefined) {
    updates.push(`year = $${idx++}`);
    params.push(data.year ? String(data.year).trim() : null);
  }

  params.push(examId);
  const { rows } = await pool.query(
    `UPDATE exams SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *;`,
    params
  );

  if (rows.length === 0) {
    throw new AppError('NOT_FOUND');
  }

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'exams.update',
    entityType: 'exams',
    entityId: examId,
    afterData: rows[0],
    ipAddress,
  });

  return rows[0];
}

export async function copyExam(examId: string, actorId: string, ipAddress?: string) {
  const { rows: source } = await pool.query('SELECT * FROM exams WHERE id = $1;', [examId]);
  if (source.length === 0) throw new AppError('NOT_FOUND');

  const src = source[0];
  const suffix = `_CP_${Date.now().toString().slice(-4)}`; // 8 karakter
  const maxBaseCodeLen = Math.max(1, 30 - suffix.length); // Maksimal 22 karakter
  const baseCode = src.code.slice(0, maxBaseCodeLen);
  const newCode = `${baseCode}${suffix}`.slice(0, 30);
  const newTitle = `[Salinan] ${src.title}`.slice(0, 200);

  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    const { rows: newExamRows } = await client.query(
      `INSERT INTO exams (
        code, title, description, duration_minutes, question_count,
        passing_score, shuffle_questions, shuffle_options,
        max_attempts_per_student, allow_review, status, year, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'draft', $11, $12)
      RETURNING *;`,
      [
        newCode,
        newTitle,
        src.description,
        src.duration_minutes,
        src.question_count,
        src.passing_score,
        src.shuffle_questions,
        src.shuffle_options,
        src.max_attempts_per_student,
        src.allow_review,
        src.year || new Date().getFullYear(),
        actorId,
      ]
    );

    const newExamId = newExamRows[0].id;

    // Copy rules
    await client.query(
      `INSERT INTO exam_question_rules (exam_id, category_id, difficulty, question_count, selected_question_ids)
       SELECT $1, category_id, difficulty, question_count, selected_question_ids
       FROM exam_question_rules
       WHERE exam_id = $2;`,
      [newExamId, examId]
    );

    await logAudit(
      {
        actorId,
        actorRole: 'admin',
        action: 'exams.copy',
        entityType: 'exams',
        entityId: newExamId,
        reason: `Copied from exam ${examId}`,
        afterData: newExamRows[0],
        ipAddress,
      },
      client
    );

    await client.query('COMMIT;');
    return newExamRows[0];
  } catch (err) {
    await client.query('ROLLBACK;');
    throw err;
  } finally {
    client.release();
  }
}

export async function addExamRule(
  examId: string,
  rule: ExamRuleInput,
  actorId: string,
  ipAddress?: string
) {
  await assertExamNotLocked(examId);

  const selectedIds = rule.selected_question_ids && rule.selected_question_ids.length > 0
    ? Array.from(new Set(rule.selected_question_ids))
    : null;
  const targetDifficulty = rule.difficulty || null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    const { rows: examCheck } = await client.query('SELECT id FROM exams WHERE id = $1 FOR UPDATE;', [examId]);
    if (examCheck.length === 0) throw new AppError('NOT_FOUND');

    // Cari aturan eksisting menggunakan IS NOT DISTINCT FROM agar difficulty = NULL tidak menghasilkan baris duplikat
    const { rows: existingRules } = await client.query(
      `SELECT id
       FROM exam_question_rules
       WHERE exam_id = $1 AND category_id = $2 AND difficulty IS NOT DISTINCT FROM $3
       ORDER BY id ASC;`,
      [examId, rule.category_id, targetDifficulty]
    );

    let savedRule;
    if (existingRules.length > 0) {
      const keepId = existingRules[0].id;
      const { rows } = await client.query(
        `UPDATE exam_question_rules
         SET question_count = $1, selected_question_ids = $2
         WHERE id = $3
         RETURNING *;`,
        [rule.question_count, selectedIds, keepId]
      );
      savedRule = rows[0];

      // Bersihkan baris duplikat historis jika sebelumnya pernah terbuat akibat NULL conflict
      if (existingRules.length > 1) {
        const dupIds = existingRules.slice(1).map((r: any) => r.id);
        await client.query(`DELETE FROM exam_question_rules WHERE id = ANY($1::uuid[]);`, [dupIds]);
      }
    } else {
      const { rows } = await client.query(
        `INSERT INTO exam_question_rules (exam_id, category_id, difficulty, question_count, selected_question_ids)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *;`,
        [examId, rule.category_id, targetDifficulty, rule.question_count, selectedIds]
      );
      savedRule = rows[0];
    }

    // Sinkronisasi otomatis total question_count pada master ujian sesuai total aturan komposisi
    await client.query(
      `UPDATE exams SET question_count = GREATEST(1, (
         SELECT COALESCE(SUM(question_count), 0) FROM exam_question_rules WHERE exam_id = $1
       )), updated_at = now() WHERE id = $1;`,
      [examId]
    );

    await logAudit(
      {
        actorId,
        actorRole: 'admin',
        action: 'exams.add_rule',
        entityType: 'exam_question_rules',
        entityId: savedRule.id,
        afterData: savedRule,
        ipAddress,
      },
      client
    );

    await client.query('COMMIT;');
    return savedRule;
  } catch (err) {
    await client.query('ROLLBACK;');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteExamRule(
  examId: string,
  ruleId: string,
  actorId: string,
  ipAddress?: string
) {
  await assertExamNotLocked(examId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    await client.query('SELECT id FROM exams WHERE id = $1 FOR UPDATE;', [examId]);

    const { rows } = await client.query(
      `DELETE FROM exam_question_rules WHERE id = $1 AND exam_id = $2 RETURNING *;`,
      [ruleId, examId]
    );

    if (rows.length === 0) throw new AppError('NOT_FOUND');

    // Sinkronisasi otomatis total question_count pada master ujian setelah penghapusan aturan (jaga minimal 1 agar tidak melanggar chk exams.question_count > 0)
    await client.query(
      `UPDATE exams SET question_count = GREATEST(1, (
         SELECT COALESCE(SUM(question_count), 0) FROM exam_question_rules WHERE exam_id = $1
       )), updated_at = now() WHERE id = $1;`,
      [examId]
    );

    await logAudit(
      {
        actorId,
        actorRole: 'admin',
        action: 'exams.delete_rule',
        entityType: 'exam_question_rules',
        entityId: ruleId,
        beforeData: rows[0],
        ipAddress,
      },
      client
    );

    await client.query('COMMIT;');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK;');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateExamRule(
  examId: string,
  ruleId: string,
  payload: number | { question_count: number; selected_question_ids?: string[] | null },
  actorId: string,
  ipAddress?: string
) {
  await assertExamNotLocked(examId);

  const count = typeof payload === 'number' ? payload : payload.question_count;
  const hasSelectedField = typeof payload === 'object' && 'selected_question_ids' in payload;
  const selectedIds = hasSelectedField
    ? (payload.selected_question_ids && payload.selected_question_ids.length > 0
        ? Array.from(new Set(payload.selected_question_ids))
        : null)
    : undefined;

  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    await client.query('SELECT id FROM exams WHERE id = $1 FOR UPDATE;', [examId]);

    let query: string;
    let params: any[];

    if (hasSelectedField) {
      query = `UPDATE exam_question_rules
               SET question_count = $1, selected_question_ids = $2
               WHERE id = $3 AND exam_id = $4
               RETURNING *;`;
      params = [count, selectedIds, ruleId, examId];
    } else {
      // Jika selected_question_ids tidak dikirim secara eksplisit, periksa apakah rule memiliki
      // array manual dengan panjang berbeda dari count baru. Jika berbeda, reset ke NULL agar tidak inkonsisten.
      query = `UPDATE exam_question_rules
               SET question_count = $1,
                   selected_question_ids = CASE 
                     WHEN selected_question_ids IS NOT NULL AND cardinality(selected_question_ids) <> $1 
                     THEN NULL 
                     ELSE selected_question_ids 
                   END
               WHERE id = $2 AND exam_id = $3
               RETURNING *;`;
      params = [count, ruleId, examId];
    }

    const { rows } = await client.query(query, params);
    if (rows.length === 0) throw new AppError('NOT_FOUND');

    // Sinkronisasi otomatis total question_count pada master ujian
    await client.query(
      `UPDATE exams SET question_count = GREATEST(1, (
         SELECT COALESCE(SUM(question_count), 0) FROM exam_question_rules WHERE exam_id = $1
       )), updated_at = now() WHERE id = $1;`,
      [examId]
    );

    await logAudit(
      {
        actorId,
        actorRole: 'admin',
        action: 'exams.update_rule',
        entityType: 'exam_question_rules',
        entityId: ruleId,
        afterData: rows[0],
        ipAddress,
      },
      client
    );

    await client.query('COMMIT;');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK;');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteExam(examId: string, actorId: string, ipAddress?: string) {
  await assertExamNotLocked(examId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    // Cek apakah masih ada sesi yang terhubung dengan ujian ini (mencegah pelanggaran foreign key)
    const { rows: sessionCheck } = await client.query(
      'SELECT COUNT(*) AS count FROM exam_sessions WHERE exam_id = $1;',
      [examId]
    );
    if (parseInt(sessionCheck[0].count, 10) > 0) {
      throw new AppError(
        'CONFIG_LOCKED',
        'Ujian tidak dapat dihapus karena masih memiliki sesi ujian yang terhubung.'
      );
    }

    await client.query('DELETE FROM exam_question_rules WHERE exam_id = $1;', [examId]);
    const { rows } = await client.query('DELETE FROM exams WHERE id = $1 RETURNING id, title, code;', [examId]);
    if (rows.length === 0) throw new AppError('NOT_FOUND');

    await client.query('COMMIT;');

    await logAudit({
      actorId,
      actorRole: 'admin',
      action: 'exams.delete',
      entityType: 'exams',
      entityId: examId,
      beforeData: rows[0],
      ipAddress,
    });

    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK;');
    throw err;
  } finally {
    client.release();
  }
}

