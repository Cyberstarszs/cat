import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/connection.js';

describe('Instant Exam Completion & Automatic Certificate Issuance (No Threshold, 100% Pass)', () => {
  let app: FastifyInstance;
  let adminToken: string;
  let studentToken: string;
  let studentId: string;
  let testIdentifier: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();

    // 1. Login Admin
    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: 'admin@ac.id',
        password: 'AdminPassword123!',
      },
    });
    expect(adminLoginRes.statusCode).toBe(200);
    adminToken = JSON.parse(adminLoginRes.body).token;

    // 2. Create Student
    testIdentifier = `NIM_INST_${Date.now().toString().slice(-6)}`;
    const studentCreateRes = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        identifier: testIdentifier,
        full_name: 'Siti Rahmawati Mahasiswa',
        institution: 'Fakultas Ilmu Administrasi UNIRA',
        email: `siti.${Date.now()}@fia.kampus.ac.id`,
        phone: '081987654321',
      },
    });
    expect(studentCreateRes.statusCode).toBe(201);
    const studentData = JSON.parse(studentCreateRes.body);
    studentId = studentData.student.id;
    const initialPassword = studentData.initial_password;

    // 3. Login Student
    const studentLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: testIdentifier,
        password: initialPassword,
      },
    });
    expect(studentLoginRes.statusCode).toBe(200);
    studentToken = JSON.parse(studentLoginRes.body).token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('Student completing exam gets instant published score and automatic certificate without threshold', async () => {
    // A. Create Question Category
    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/question-categories',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        name: `Laboratorium Kebijakan Instan ${Date.now().toString().slice(-4)}`,
        description: 'Uji sertifikasi instan',
      },
    });
    expect(catRes.statusCode).toBe(201);
    const catId = JSON.parse(catRes.body).category.id;

    // B. Create Question with Options
    const qRes = await app.inject({
      method: 'POST',
      url: '/api/v1/questions',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        category_id: catId,
        stem: 'Apa langkah awal dalam perumusan kebijakan publik yang akuntabel?',
        weight: 10.0,
        options: [
          { position: 1, option_text: 'Identifikasi masalah dan penyusunan agenda', is_correct: true },
          { position: 2, option_text: 'Langsung mengalokasikan anggaran tanpa kajian', is_correct: false },
        ],
      },
    });
    expect(qRes.statusCode).toBe(201);

    // C. Create Exam without passing threshold requirement (passing_score defaults to 0)
    const examCode = `EX_INST_${Date.now().toString().slice(-4)}`;
    const examRes = await app.inject({
      method: 'POST',
      url: '/api/v1/exams',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        code: examCode,
        title: 'Asesmen Sertifikasi Kelulusan Instan',
        description: 'Ujian kompetensi tanpa batas bawah kelulusan',
        duration_minutes: 60,
        question_count: 1,
        status: 'active',
      },
    });
    expect(examRes.statusCode).toBe(201);
    const exam = JSON.parse(examRes.body).exam;

    // D. Define Exam Rules
    await app.inject({
      method: 'POST',
      url: `/api/v1/exams/${exam.id}/rules`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        rules: [{ category_id: catId, question_count: 1 }],
      },
    });

    // E. Schedule Session & Publish
    const now = new Date();
    const startTime = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
    const endTime = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

    const sessRes = await app.inject({
      method: 'POST',
      url: '/api/v1/sessions',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        exam_id: exam.id,
        code: `SESS_${Date.now().toString().slice(-4)}`,
        name: 'Sesi Ujian Sertifikasi Langsung',
        starts_at: startTime,
        ends_at: endTime,
        max_capacity: 50,
      },
    });
    expect(sessRes.statusCode).toBe(201);
    const session = JSON.parse(sessRes.body).session;

    await app.inject({
      method: 'POST',
      url: `/api/v1/sessions/${session.id}/publish`,
      headers: { authorization: `Bearer ${adminToken}` },
    });

    // F. Enroll Student
    const enrollRes = await app.inject({
      method: 'POST',
      url: `/api/v1/sessions/${session.id}/enrollments`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        student_identifiers: [testIdentifier],
      },
    });
    expect(enrollRes.statusCode).toBe(200);

    // G. Student Starts Exam
    const startRes = await app.inject({
      method: 'POST',
      url: `/api/v1/sessions/${session.id}/start`,
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(startRes.statusCode).toBe(200);
    const attemptId = JSON.parse(startRes.body).attempt_id;
    expect(attemptId).toBeDefined();

    // H. Student Answers Question
    const qListRes = await app.inject({
      method: 'GET',
      url: `/api/v1/attempts/${attemptId}/questions`,
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(qListRes.statusCode).toBe(200);
    const qList = JSON.parse(qListRes.body).questions;
    expect(qList).toHaveLength(1);

    const chosenOpt = qList[0].options[0]; // Select option
    await app.inject({
      method: 'PUT',
      url: `/api/v1/attempts/${attemptId}/answers/1`,
      headers: { authorization: `Bearer ${studentToken}` },
      payload: {
        selected_option_id: chosenOpt.id,
        is_flagged: false,
        client_seq: 1,
      },
    });

    // I. Student Submits Exam (Kumpul Ujian)
    const submitRes = await app.inject({
      method: 'POST',
      url: `/api/v1/attempts/${attemptId}/submit`,
      headers: { authorization: `Bearer ${studentToken}` },
      payload: { reason: 'manual' },
    });
    expect(submitRes.statusCode).toBe(200);
    const submitBody = JSON.parse(submitRes.body);

    // CRITICAL CHECKS:
    // 1. Result is already published and available
    expect(submitBody.result_id).toBeDefined();
    expect(submitBody.score).toBeDefined();
    // 2. Passed is TRUE (Ambang batas bawah dihapus, semua lulus)
    expect(submitBody.passed).toBe(true);
    // 3. Certificate is ALREADY issued immediately
    expect(submitBody.certificate_id).toBeDefined();
    const certId = submitBody.certificate_id;

    // J. Student checks /attempts/:id/result immediately (WITHOUT admin publishing)
    const resultRes = await app.inject({
      method: 'GET',
      url: `/api/v1/attempts/${attemptId}/result`,
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(resultRes.statusCode).toBe(200);
    const resData = JSON.parse(resultRes.body).result;
    expect(resData.status).toBe('published'); // Langsung published!
    expect(resData.passed).toBe(true); // Lulus!
    expect(resData.certificate_id).toBe(certId); // Sertifikat valid!
    expect(resData.certificate_no).toMatch(/^CERT-\d{4}-\d{4}$/); // Nomor sertifikat resmi!

    // K. Student downloads Certificate PDF immediately
    const certPdfRes = await app.inject({
      method: 'GET',
      url: `/api/v1/certificates/${certId}/pdf`,
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(certPdfRes.statusCode).toBe(200);
    expect(certPdfRes.headers['content-type']).toContain('application/pdf');
    const pdfBuf = certPdfRes.rawPayload;
    expect(pdfBuf.subarray(0, 4).toString('ascii')).toBe('%PDF'); // Valid binary PDF

    // L. Check email queue in database (Email outbox is queued automatically)
    const outboxCheck = await pool.query(
      `SELECT * FROM email_outbox WHERE certificate_id = $1;`,
      [certId]
    );
    expect(outboxCheck.rows.length).toBeGreaterThan(0);
    expect(['pending', 'sending', 'sent']).toContain(outboxCheck.rows[0].status);
    expect(outboxCheck.rows[0].subject).toContain('Sertifikat Kelulusan Uji Kompetensi');

    // M. Public verification without login
    const verifyCode = resData.verification_code;
    const verifyRes = await app.inject({
      method: 'GET',
      url: `/api/v1/verify/${verifyCode}`,
    });
    expect(verifyRes.statusCode).toBe(200);
    const verifyData = JSON.parse(verifyRes.body).certificate;
    expect(verifyData.is_valid).toBe(true);
    expect(verifyData.exam.passed).toBe(true);
    expect(verifyData.recipient.name).toBe('Siti Rahmawati Mahasiswa');
  });
});
