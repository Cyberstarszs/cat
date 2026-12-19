import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/connection.js';
import { parseAndPreviewQuestionsCSV } from '../../src/modules/questions/questions.service.js';

describe('Regression Tests: Question Bank, Exam Rules & Session Creation Bugs', () => {
  let app: FastifyInstance;
  let adminToken: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();

    await pool.query(
      `UPDATE users SET status = 'active', failed_login_count = 0, locked_until = NULL WHERE lower(email) = 'admin@fia.kampus.ac.id';`
    );

    let loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: 'admin@fia.kampus.ac.id',
        password: 'NewAdminSecret2026!',
      },
    });
    if (loginRes.statusCode !== 200) {
      loginRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          username: 'admin@fia.kampus.ac.id',
          password: 'AdminPassword123!',
        },
      });
    }
    expect(loginRes.statusCode).toBe(200);
    adminToken = JSON.parse(loginRes.body).token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('1. GET /exams should not multiply total_rules_count when an exam has multiple sessions (Cartesian product fix)', async () => {
    const suffix = Date.now().toString().slice(-5);

    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/question-categories',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `CatCartesian-${suffix}` },
    });
    expect(catRes.statusCode).toBe(201);
    const categoryId = JSON.parse(catRes.body).category.id;

    // Create 5 active questions in year 2091
    for (let i = 1; i <= 5; i++) {
      const qRes = await app.inject({
        method: 'POST',
        url: '/api/v1/questions',
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          category_id: categoryId,
          stem: `Soal uji Cartesian ${suffix} #${i}`,
          difficulty: 1,
          weight: 1,
          year: '2091',
          status: 'active',
          options: [
            { position: 1, option_text: 'Benar', is_correct: true },
            { position: 2, option_text: 'Salah', is_correct: false },
          ],
        },
      });
      expect(qRes.statusCode).toBe(201);
    }

    const examRes = await app.inject({
      method: 'POST',
      url: '/api/v1/exams',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        code: `EXCART-${suffix}`,
        title: `Ujian Cartesian ${suffix}`,
        duration_minutes: 60,
        question_count: 5,
        passing_score: 0,
        year: '2091',
        status: 'active',
      },
    });
    expect(examRes.statusCode).toBe(201);
    const examId = JSON.parse(examRes.body).exam.id;

    // Add rule with difficulty = null twice -> must NOT duplicate
    const ruleRes1 = await app.inject({
      method: 'POST',
      url: `/api/v1/exams/${examId}/rules`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { category_id: categoryId, question_count: 5 },
    });
    expect(ruleRes1.statusCode).toBe(201);

    const ruleRes2 = await app.inject({
      method: 'POST',
      url: `/api/v1/exams/${examId}/rules`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { category_id: categoryId, question_count: 5 },
    });
    expect(ruleRes2.statusCode).toBe(201);

    // Create 2 sessions for the same exam
    for (let sIdx = 1; sIdx <= 2; sIdx++) {
      const sRes = await app.inject({
        method: 'POST',
        url: '/api/v1/sessions',
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          exam_id: examId,
          code: `SESC-${suffix}-${sIdx}`,
          name: `Sesi ${sIdx}`,
          starts_at: `2027-05-0${sIdx}T08:00:00+07:00`,
          ends_at: `2027-05-0${sIdx}T09:30:00+07:00`,
          capacity: 27,
        },
      });
      expect(sRes.statusCode).toBe(201);
    }

    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/exams',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.statusCode).toBe(200);
    const foundExam = JSON.parse(listRes.body).data.find((e: any) => e.id === examId);
    expect(foundExam).toBeDefined();
    expect(Number(foundExam.session_count)).toBe(2);
    expect(Number(foundExam.total_rules_count)).toBe(5);
    expect(Number(foundExam.question_count)).toBe(5);

    // Also test updating title/description without changing locked core fields
    const patchExamRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/exams/${examId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: `Ujian Cartesian Updated ${suffix}`,
        duration_minutes: 60,
        passing_score: 0,
        shuffle_questions: true,
        shuffle_options: true,
      },
    });
    expect(patchExamRes.statusCode).toBe(200);
    expect(JSON.parse(patchExamRes.body).exam.title).toBe(`Ujian Cartesian Updated ${suffix}`);

    // Cleanup test records (questions/versions are append-only, so soft-delete questions)
    await pool.query('DELETE FROM exam_sessions WHERE exam_id = $1;', [examId]);
    await pool.query('DELETE FROM exam_question_rules WHERE exam_id = $1;', [examId]);
    await pool.query('DELETE FROM exams WHERE id = $1;', [examId]);
    await pool.query('UPDATE questions SET deleted_at = now() WHERE category_id = $1;', [categoryId]);
  });

  it('2. POST /sessions should reject when exam has rules with insufficient question pool for year', async () => {
    const suffix = Date.now().toString().slice(-5);

    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/question-categories',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `CatPool-${suffix}` },
    });
    const categoryId = JSON.parse(catRes.body).category.id;

    const examRes = await app.inject({
      method: 'POST',
      url: '/api/v1/exams',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        code: `EXPOOL-${suffix}`,
        title: `Ujian Pool Kurang ${suffix}`,
        duration_minutes: 60,
        question_count: 10,
        year: '2092',
        status: 'active',
      },
    });
    const examId = JSON.parse(examRes.body).exam.id;

    await app.inject({
      method: 'POST',
      url: `/api/v1/exams/${examId}/rules`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { category_id: categoryId, question_count: 10 },
    });

    const sessRes = await app.inject({
      method: 'POST',
      url: '/api/v1/sessions',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        exam_id: examId,
        code: `SESP-${suffix}`,
        name: 'Sesi Pool Kurang',
        starts_at: '2027-06-01T08:00:00+07:00',
        ends_at: '2027-06-01T09:30:00+07:00',
      },
    });
    expect(sessRes.statusCode).toBe(409);
    expect(JSON.parse(sessRes.body).error.code).toBe('QUESTION_POOL_INSUFFICIENT');

    await pool.query('DELETE FROM exam_question_rules WHERE exam_id = $1;', [examId]);
    await pool.query('DELETE FROM exams WHERE id = $1;', [examId]);
    await pool.query('DELETE FROM question_categories WHERE id = $1;', [categoryId]);
  });

  it('3. CSV preview should normalize uppercase headers and comma decimal weights', () => {
    const csvContent = [
      'Kategori,Tingkat,Bobot,Soal,Opsi_A,Opsi_B,Kunci,Pembahasan',
      'TWK,2,"1,5",Siapa perumus dasar negara?,Soekarno,Hatta,A,Pembahasan singkat',
    ].join('\n');

    const preview = parseAndPreviewQuestionsCSV(Buffer.from(csvContent, 'utf8'));
    expect(preview.totalRows).toBe(1);
    expect(preview.validRows).toBe(1);
    expect(preview.invalidRows).toBe(0);
    expect(preview.parsedPayload[0].weight).toBe(1.5);
    expect(preview.parsedPayload[0].categoryName).toBe('TWK');
  });
});
