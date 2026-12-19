import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import AdmZip from 'adm-zip';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/connection.js';

describe('Services & Laboratory Modules Integration Tests', () => {
  let app: FastifyInstance;
  let adminCookie: string;
  let studentCookie: string;
  let studentId: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();

    // 1. Login as Admin
    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: 'admin@ac.id',
        password: 'AdminPassword123!',
      },
    });
    expect(adminLoginRes.statusCode).toBe(200);
    adminCookie = adminLoginRes.headers['set-cookie'] as string;
    const adminToken = JSON.parse(adminLoginRes.body).token;

    // 2. Create student account for tests via /students
    const testIdentifier = `NIM_SPSS_${Date.now().toString().slice(-6)}`;
    const createStudentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        identifier: testIdentifier,
        full_name: 'Mahasiswa Lab SPSS',
        institution: 'Fakultas Ilmu Administrasi',
        email: `student.spss.${Date.now()}@fia.kampus.ac.id`,
        phone: '08123456789',
      },
    });
    expect(createStudentRes.statusCode).toBe(201);
    const studentData = JSON.parse(createStudentRes.body);
    studentId = studentData.student.id;
    const studentPassword = studentData.initial_password;

    // 3. Login as Student
    const studentLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: testIdentifier,
        password: studentPassword,
      },
    });
    expect(studentLoginRes.statusCode).toBe(200);
    studentCookie = studentLoginRes.headers['set-cookie'] as string;

    // Grant access for SPSS and NVivo via Admin endpoint
    await app.inject({
      method: 'POST',
      url: '/api/v1/services/permissions/toggle',
      headers: { cookie: adminCookie },
      payload: { user_id: studentId, service: 'spss', granted: true },
    });
    await app.inject({
      method: 'POST',
      url: '/api/v1/services/permissions/toggle',
      headers: { cookie: adminCookie },
      payload: { user_id: studentId, service: 'nvivo', granted: true },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  // ----------------------------------------------------
  // POLICY BRIEF TESTS
  // ----------------------------------------------------
  describe('Policy Brief Endpoints', () => {
    let createdPbId: string;

    it('Admin can create a new Policy Brief', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/services/policy-briefs',
        headers: { cookie: adminCookie },
        payload: {
          title: 'Strategi Ketahanan Pangan Melalui Program Makan Bergizi Gratis (MBG)',
          sector: 'Kebijakan MBG',
          authors: 'Dr. Dosen Ahli & Tim Peneliti FIA',
          executive_summary: 'Ringkasan analisis urgensi pasokan pangan lokal dan tata kelola transparansi dana APBD untuk program MBG...',
          recommendations: '1. Penguatan BUMDes sebagai mitra pasok utama. 2. Integrasi verifikasi digital menu.',
          file_name: 'Policy_Brief_Ketahanan_Pangan_MBG.pdf',
          file_data: Buffer.from('PDF_SAMPLE_DATA').toString('base64'),
          file_size_bytes: 1024,
        },
      });

      expect(res.statusCode).toBe(201);
      const data = JSON.parse(res.payload);
      expect(data.item).toBeDefined();
      expect(data.item.title).toContain('Makan Bergizi Gratis');
      createdPbId = data.item.id;
    });

    it('Student CANNOT create a Policy Brief (Admin only)', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/services/policy-briefs',
        headers: { cookie: studentCookie },
        payload: {
          title: 'Ilegal Attempt',
          sector: 'Umum',
          authors: 'Mahasiswa',
          executive_summary: 'Should fail',
          recommendations: 'Should fail',
          file_name: 'test.pdf',
        },
      });
      expect(res.statusCode).toBe(403);
    });

    it('Anyone can list Policy Briefs and download', async () => {
      const listRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/policy-briefs',
      });
      expect(listRes.statusCode).toBe(200);
      const listData = JSON.parse(listRes.payload);
      expect(listData.items.length).toBeGreaterThanOrEqual(1);

      const downloadRes = await app.inject({
        method: 'GET',
        url: `/api/v1/services/policy-briefs/${createdPbId}/download`,
      });
      expect(downloadRes.statusCode).toBe(200);
      expect(downloadRes.headers['content-disposition']).toContain('Policy_Brief_Ketahanan_Pangan_MBG.pdf');
    });

    it('Admin can delete Policy Brief', async () => {
      const delRes = await app.inject({
        method: 'DELETE',
        url: `/api/v1/services/policy-briefs/${createdPbId}`,
        headers: { cookie: adminCookie },
      });
      expect(delRes.statusCode).toBe(200);
    });
  });

  // ----------------------------------------------------
  // NVIVO RESOURCES TESTS
  // ----------------------------------------------------
  describe('NVivo Resources Endpoints', () => {
    let nvivoId: string;

    it('Admin can list and create NVivo resources', async () => {
      const createRes = await app.inject({
        method: 'POST',
        url: '/api/v1/services/nvivo-resources',
        headers: { cookie: adminCookie },
        payload: {
          title: 'Template Wawancara Pemangku Kepentingan MBG',
          category: 'template_transcript',
          description: 'Format baku transkrip dialog wawancara mendalam dengan narasumber dinas terkait.',
          file_name: 'Template_Wawancara_MBG.docx',
          file_data: Buffer.from('DOCX_SAMPLE_DATA').toString('base64'),
          file_size_bytes: 2048,
        },
      });
      expect(createRes.statusCode).toBe(201);
      nvivoId = JSON.parse(createRes.payload).item.id;

      const listRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/nvivo-resources',
      });
      expect(listRes.statusCode).toBe(200);
      expect(JSON.parse(listRes.payload).items.length).toBeGreaterThanOrEqual(1);

      // Clean up
      await app.inject({
        method: 'DELETE',
        url: `/api/v1/services/nvivo-resources/${nvivoId}`,
        headers: { cookie: adminCookie },
      });
    });
  });

  // ----------------------------------------------------
  // SPSS PRACTICES TESTS (STUDENT + ADMIN MONITORING)
  // ----------------------------------------------------
  describe('SPSS Practices Endpoints', () => {
    let practiceId: string;

    it('Student can create a new SPSS questionnaire practice', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: studentCookie },
        payload: {
          title: 'Analisis Kepuasan Siswa terhadap Program Makan Bergizi Gratis',
          description: 'Praktikum Statistik Sosial 2026',
          variable_name: 'MBG',
          questions: [
            { id: 'q1', code: 'VAR001', text: 'Kualitas rasa dan kebersihan makanan' },
            { id: 'q2', code: 'VAR002', text: 'Ketepatan waktu distribusi makanan' },
            { id: 'q3', code: 'VAR003', text: 'Kepuasan umum terhadap program' },
          ],
        },
      });
      expect(res.statusCode).toBe(201);
      const data = JSON.parse(res.payload);
      expect(data.item.id).toBeDefined();
      practiceId = data.item.id;
    });

    it('Student can simulate 30 realistic respondents data in 1 click', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/services/spss/practices/${practiceId}/simulate`,
        headers: { cookie: studentCookie },
        payload: { count: 30 },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.item.respondents_data.length).toBe(30);
      expect(data.item.respondents_data[0].values.VAR001).toBeGreaterThanOrEqual(1);
      expect(data.item.respondents_data[0].values.VAR001).toBeLessThanOrEqual(5);
    });

    it('Student can export SPSS-ready CSV', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/services/spss/practices/${practiceId}/export/csv`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      const csv = res.payload;
      expect(csv).toContain('RespID,VAR001,VAR002,VAR003');
      // Verify rows
      const lines = csv.trim().split('\r\n');
      expect(lines.length).toBe(31); // 1 header + 30 respondents
    });

    it('Student can export IBM SPSS Syntax script (.sps)', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/services/spss/practices/${practiceId}/export/sps`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      const sps = res.payload;
      expect(sps).toContain('VARIABLE LABELS');
      expect(sps).toContain("VAR001 'Kualitas rasa dan kebersihan makanan'");
      expect(sps).toContain('VALUE LABELS');
      expect(sps).toContain("1 'Sangat Tidak Setuju / Sangat Tidak Puas'");
      expect(sps).toContain("5 'Sangat Setuju / Sangat Puas'");
      expect(sps).toContain('EXECUTE.');
    });

    it('Admin can monitor all students practices', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/services/spss/all-practices',
        headers: { cookie: adminCookie },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.items.some((p: any) => p.id === practiceId)).toBe(true);
    });

    it('Student can update practice with null/undefined fields without validation error (Bug regression)', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/api/v1/services/spss/practices/${practiceId}`,
        headers: { cookie: studentCookie },
        payload: {
          title: 'Updated Title',
          description: null,
          variable_name: null,
          questions: [
            { id: 'q1', code: 'VAR001', text: 'Kualitas rasa dan kebersihan' },
          ],
          respondents_data: [],
        },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.item.title).toBe('Updated Title');
    });

    it('Student can delete their own practice', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/services/spss/practices/${practiceId}`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
    });
  });

  // ----------------------------------------------------
  // NVIVO PRACTICES (QUALITATIVE INTERVIEW & CODING) TESTS
  // ----------------------------------------------------
  describe('NVivo Qualitative Practices Endpoints', () => {
    let nvivoPracticeId: string;

    it('Student can create a qualitative interview practice with questions and nodes', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/services/nvivo/practices',
        headers: { cookie: studentCookie },
        payload: {
          title: 'Analisis Kualitatif Tata Kelola Dapur MBG di Pamekasan',
          research_topic: 'Implementasi Program MBG',
          description: 'Eksplorasi kendala rantai pasok dan partisipasi orang tua',
          target_informants: 'Kepala Sekolah, Komite, Pengelola Katering',
          questions: [
            {
              id: 'q1',
              code: 'WQ01',
              question: 'Bagaimana koordinasi antara pihak sekolah dan katering harian?',
              objective: 'Rantai pasok',
              target_nodes: ['NODE_01'],
            },
            {
              id: 'q2',
              code: 'WQ02',
              question: 'Apa saja masukan orang tua mengenai cita rasa dan higienitas menu?',
              objective: 'Kualitas gizi',
              target_nodes: ['NODE_02'],
            },
          ],
          nodes: [
            {
              id: 'n1',
              code: 'NODE_01',
              name: 'Manajemen Distribusi & Waktu',
              description: 'Kutipan mengenai ketepatan waktu pengiriman',
              color: '#3B82F6',
            },
            {
              id: 'n2',
              code: 'NODE_02',
              name: 'Standar Mutu Pangan & Higienitas',
              description: 'Kutipan mengenai rasa, kebersihan boks, dan menu',
              color: '#10B981',
            },
          ],
        },
      });
      expect(res.statusCode).toBe(201);
      const data = JSON.parse(res.payload);
      expect(data.item.id).toBeDefined();
      expect(data.item.questions.length).toBe(2);
      expect(data.item.nodes.length).toBe(2);
      nvivoPracticeId = data.item.id;
    });

    it('Student can simulate realistic qualitative interview transcripts', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/services/nvivo/practices/${nvivoPracticeId}/simulate`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.item.informants.length).toBe(3);
      expect(data.item.informants[0].answers.WQ01).toBeDefined();
      expect(data.item.informants[0].answers.WQ01.length).toBeGreaterThan(20);
    });

    it('Student can export NVivo-compatible Autocoding transcript document', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/services/nvivo/practices/${nvivoPracticeId}/export/transcript`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      expect(res.payload).toContain('DOKUMEN TRANSKRIP WAWANCARA KUALITATIF');
      expect(res.payload).toContain('# INFORMAN 1');
      expect(res.payload).toContain('## WQ01 - Bagaimana koordinasi');
      expect(res.payload).toContain('[JAWABAN]');
    });

    it('Student can export NVivo-compatible Codebook CSV', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/services/nvivo/practices/${nvivoPracticeId}/export/codebook`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.payload).toContain('Node Code,Node Name,Hierarchical Path,Description,Color,Associated Questions');
      expect(res.payload).toContain('NODE_01');
      expect(res.payload).toContain('Manajemen Distribusi & Waktu');
    });

    it('Admin can monitor all students qualitative practices', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/services/nvivo/all-practices',
        headers: { cookie: adminCookie },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.items.some((p: any) => p.id === nvivoPracticeId)).toBe(true);
    });

    it('Student can update NVivo practice with null fields and empty objects without validation error', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/api/v1/services/nvivo/practices/${nvivoPracticeId}`,
        headers: { cookie: studentCookie },
        payload: {
          title: 'Updated NVivo Title',
          research_topic: null,
          description: null,
          target_informants: null,
          questions: [
            { id: 'q1', code: 'WQ01', question: 'Pertanyaan', objective: null, target_nodes: [] },
          ],
          nodes: [
            { id: 'n1', code: 'NODE_01', name: 'Tema 1', description: '', color: null },
          ],
          informants: [
            { id: 'inf_1', name: 'Narasumber', role: 'Informan', institution: null, answers: {} },
          ],
        },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.item.title).toBe('Updated NVivo Title');
    });

    it('Student can delete their own qualitative practice', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/services/nvivo/practices/${nvivoPracticeId}`,
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
    });
  });
  // ----------------------------------------------------
  // SERVICE ACCESS PERMISSIONS ENDPOINTS & LOGIC TESTS
  // ----------------------------------------------------
  describe('Service Access Permissions Control', () => {
    it('Admin can list students and their laboratory permissions', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/services/permissions?service=spss',
        headers: { cookie: adminCookie },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(Array.isArray(data.users)).toBe(true);
      expect(data.users.length).toBeGreaterThanOrEqual(1);
    });

    it('Student can check their own laboratory access status', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: studentCookie },
      });
      expect(res.statusCode).toBe(200);
      const data = JSON.parse(res.payload);
      expect(data.spss).toBe(true);
      expect(data.nvivo).toBe(true);
    });

    it('When admin revokes SPSS access, student is blocked from creating practice', async () => {
      // 1. Revoke access
      const toggleRes = await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: false },
      });
      expect(toggleRes.statusCode).toBe(200);

      // 2. Student attempt create -> should return 403
      const blockedRes = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: studentCookie },
        payload: {
          title: 'Blocked Attempt Without Permission',
          questions: [{ id: 'q1', code: 'VAR001', text: 'Sample' }],
        },
      });
      expect(blockedRes.statusCode).toBe(403);

      // 3. Admin re-grants access
      const regrantRes = await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: true },
      });
      expect(regrantRes.statusCode).toBe(200);
    });

    it('Strict isolation: Granting SPSS access does NOT grant NVivo access, and vice versa', async () => {
      // 1. Cabut kedua akses
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: false },
      });
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'nvivo', granted: false },
      });

      let accessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: studentCookie },
      });
      let access = JSON.parse(accessRes.payload);
      expect(access.spss).toBe(false);
      expect(access.nvivo).toBe(false);

      // 2. Beri izin SPSS SAJA
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: true },
      });

      accessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: studentCookie },
      });
      access = JSON.parse(accessRes.payload);
      expect(access.spss).toBe(true);
      expect(access.nvivo).toBe(false); // HARUS TETAP FALSE

      // Mahasiswa BISA buat SPSS
      const spssOk = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: studentCookie },
        payload: { title: 'Latihan SPSS Terisolasi', questions: [] },
      });
      expect(spssOk.statusCode).toBe(201);

      // Mahasiswa TIDAK BISA buat NVivo (403 Forbidden)
      const nvivoBlocked = await app.inject({
        method: 'POST',
        url: '/api/v1/services/nvivo/practices',
        headers: { cookie: studentCookie },
        payload: { title: 'Percobaan NVivo Terblokir', research_topic: 'Topik Terblokir', questions: [] },
      });
      expect(nvivoBlocked.statusCode).toBe(403);

      // 3. Sekarang beri izin NVivo dan cabut SPSS
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: false },
      });
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'nvivo', granted: true },
      });

      accessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: studentCookie },
      });
      access = JSON.parse(accessRes.payload);
      expect(access.spss).toBe(false); // HARUS FALSE
      expect(access.nvivo).toBe(true);  // HARUS TRUE

      // Mahasiswa TIDAK BISA buat SPSS (403 Forbidden)
      const spssBlocked = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: studentCookie },
        payload: { title: 'Percobaan SPSS Terblokir', questions: [] },
      });
      expect(spssBlocked.statusCode).toBe(403);

      // Mahasiswa BISA buat NVivo (201 Created)
      const nvivoOk = await app.inject({
        method: 'POST',
        url: '/api/v1/services/nvivo/practices',
        headers: { cookie: studentCookie },
        payload: { title: 'Latihan NVivo Terisolasi', research_topic: 'Topik Terisolasi' },
      });
      expect(nvivoOk.statusCode).toBe(201);

      // Kembalikan izin keduanya untuk stabilitas test lainnya
      await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: studentId, service: 'spss', granted: true },
      });
    });

    it('Default Access Policy: Mahasiswa has default active access, while Umum is blocked until admin approval', async () => {
      // 1. Buat mahasiswa baru via /api/v1/students
      const mhsId = `MHS_${Date.now().toString().slice(-6)}`;
      const mhsEmail = `mhs.default.${Date.now()}@fia.kampus.ac.id`;
      const mhsReg = await app.inject({
        method: 'POST',
        url: '/api/v1/students',
        headers: { cookie: adminCookie },
        payload: {
          identifier: mhsId,
          full_name: 'Mahasiswa Otomatis Aktif',
          email: mhsEmail,
          institution: 'FIA Universitas Madura',
          role: 'mahasiswa',
        },
      });
      expect(mhsReg.statusCode).toBe(201);
      const mhsData = JSON.parse(mhsReg.body);
      const mhsPassword = mhsData.initial_password;

      // Login sebagai mahasiswa baru
      const mhsLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { username: mhsId, password: mhsPassword },
      });
      expect(mhsLogin.statusCode).toBe(200);
      const mhsCookie = mhsLogin.headers['set-cookie'] as string;
      const mhsUserObj = JSON.parse(mhsLogin.payload).user;

      // Default mahasiswa: SPSS langsung true, NVivo default false (butuh izin eksplisit admin)
      expect(mhsUserObj.services_access.spss).toBe(true);
      expect(mhsUserObj.services_access.nvivo).toBe(false);

      const mhsAccessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: mhsCookie },
      });
      expect(JSON.parse(mhsAccessRes.payload)).toEqual({ spss: true, nvivo: false });

      // 2. Buat peserta umum baru via /api/v1/students
      const umumId = `UMUM_${Date.now().toString().slice(-6)}`;
      const umumEmail = `umum.default.${Date.now()}@gmail.com`;
      const umumReg = await app.inject({
        method: 'POST',
        url: '/api/v1/students',
        headers: { cookie: adminCookie },
        payload: {
          identifier: umumId,
          full_name: 'Peserta Kategori Umum',
          email: umumEmail,
          institution: 'Umum',
          role: 'umum',
        },
      });
      expect(umumReg.statusCode).toBe(201);
      const umumData = JSON.parse(umumReg.body);
      const umumUserId = umumData.student.id;
      const umumPassword = umumData.initial_password;

      // Login sebagai peserta umum
      const umumLogin = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { username: umumId, password: umumPassword },
      });
      expect(umumLogin.statusCode).toBe(200);
      const umumCookie = umumLogin.headers['set-cookie'] as string;
      const umumUserObj = JSON.parse(umumLogin.payload).user;

      // Default umum harus FALSE (belum disetujui admin)
      expect(umumUserObj.services_access.spss).toBe(false);
      expect(umumUserObj.services_access.nvivo).toBe(false);

      const umumAccessRes = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: umumCookie },
      });
      expect(JSON.parse(umumAccessRes.payload)).toEqual({ spss: false, nvivo: false });

      // Peserta umum coba buat praktikum SPSS -> 403 Forbidden
      const umumBlocked = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: umumCookie },
        payload: { title: 'Percobaan Umum Tanpa Izin', questions: [] },
      });
      expect(umumBlocked.statusCode).toBe(403);

      // 3. Admin memberi persetujuan khusus untuk peserta umum
      const grantRes = await app.inject({
        method: 'POST',
        url: '/api/v1/services/permissions/toggle',
        headers: { cookie: adminCookie },
        payload: { user_id: umumUserId, service: 'spss', granted: true },
      });
      expect(grantRes.statusCode).toBe(200);

      // Sekarang peserta umum diizinkan buat praktikum SPSS
      const umumGrantedAccess = await app.inject({
        method: 'GET',
        url: '/api/v1/services/my-access',
        headers: { cookie: umumCookie },
      });
      expect(JSON.parse(umumGrantedAccess.payload).spss).toBe(true);

      const umumAllowed = await app.inject({
        method: 'POST',
        url: '/api/v1/services/spss/practices',
        headers: { cookie: umumCookie },
        payload: { title: 'Praktikum SPSS Resmi Peserta Umum', questions: [] },
      });
      expect(umumAllowed.statusCode).toBe(201);
    });
  });
});
