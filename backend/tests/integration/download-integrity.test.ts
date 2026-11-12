import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import AdmZip from 'adm-zip';
import { buildApp } from '../../src/app.js';

describe('Download & Export File Format Real-World Integrity (PDF, DOCX, CSV, SPS, TXT)', () => {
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

    // 2. Create student account
    const testIdentifier = `NIM_DL_${Date.now().toString().slice(-6)}`;
    const createStudentRes = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        identifier: testIdentifier,
        full_name: 'Mahasiswa Audit Download',
        institution: 'Fakultas Ilmu Administrasi',
        email: `student.dl.${Date.now()}@fia.kampus.ac.id`,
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

    // Grant permissions for SPSS & NVivo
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

  // 1. Policy Brief Download (PDF)
  it('Policy Brief PDF download returns authentic binary PDF (%PDF magic bytes)', async () => {
    const pbRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/policy-briefs',
      headers: { cookie: adminCookie },
      payload: {
        title: 'Strategi Ketahanan Pangan Melalui Program Makan Bergizi Gratis (MBG)',
        sector: 'Kebijakan MBG',
        authors: 'Lab Kebijakan Publik FIA UNIRA',
        executive_summary: 'Ringkasan analisis urgensi pasokan pangan lokal dan tata kelola transparansi dana APBD.',
        recommendations: '1. Penguatan BUMDes sebagai mitra pasok utama. 2. Integrasi verifikasi digital menu.',
        file_name: 'Policy_Brief_MBG.pdf',
      },
    });
    expect(pbRes.statusCode).toBe(201);
    const pbId = JSON.parse(pbRes.payload).item.id;

    const downloadRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/policy-briefs/${pbId}/download`,
    });
    expect(downloadRes.statusCode).toBe(200);
    expect(downloadRes.headers['content-type']).toContain('application/pdf');
    const rawBuf = downloadRes.rawPayload;
    expect(rawBuf.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(rawBuf.length).toBeGreaterThan(1000);
  });

  // 2. NVivo Resource Download (DOCX)
  it('NVivo DOCX resource download returns authentic OpenXML ZIP package with word/document.xml', async () => {
    const resPost = await app.inject({
      method: 'POST',
      url: '/api/v1/services/nvivo-resources',
      headers: { cookie: adminCookie },
      payload: {
        title: 'Format Transkrip Wawancara Baku NVivo',
        category: 'Transkrip Wawancara',
        description: 'Standar transkrip siap autocoding heading.',
        file_name: 'Format_Transkrip_NVivo.docx',
      },
    });
    expect(resPost.statusCode).toBe(201);
    const resId = JSON.parse(resPost.payload).item.id;

    const downloadRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/nvivo-resources/${resId}/download`,
    });
    expect(downloadRes.statusCode).toBe(200);
    expect(downloadRes.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const rawBuf = downloadRes.rawPayload;
    // Magic bytes for ZIP: PK\x03\x04
    expect(rawBuf.subarray(0, 2).toString('ascii')).toBe('PK');

    // Unpack ZIP and check valid OpenXML parts
    const zip = new AdmZip(rawBuf);
    const entryNames = zip.getEntries().map((e) => e.entryName);
    expect(entryNames).toContain('[Content_Types].xml');
    expect(entryNames).toContain('_rels/.rels');
    expect(entryNames).toContain('word/document.xml');
  });

  // 3. Thesis Repository Download (PDF & DOCX)
  it('Thesis PDF download returns authentic binary PDF (%PDF)', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/theses',
      headers: { cookie: adminCookie },
      payload: {
        title: 'Efektivitas Transformasi Digital Birokrasi Daerah Madura',
        author_name: 'Dewi Lestari',
        identifier: '202409988',
        department: 'Administrasi Publik',
        degree: 'S1',
        year: 2024,
        abstract: 'Penelitian ini menguji efektivitas transformasi digital pada layanan perizinan terpadu.',
        file_name: 'Skripsi_Dewi_Lestari.pdf',
      },
    });
    expect(createRes.statusCode).toBe(201);
    const thesisId = JSON.parse(createRes.payload).item.id;

    const dlRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/theses/${thesisId}/download`,
      headers: { cookie: adminCookie },
    });
    expect(dlRes.statusCode).toBe(200);
    expect(dlRes.headers['content-type']).toContain('application/pdf');
    const rawBuf = dlRes.rawPayload;
    expect(rawBuf.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(rawBuf.length).toBeGreaterThan(1000);
  });

  it('Thesis DOCX download returns authentic OpenXML ZIP package', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/theses',
      headers: { cookie: adminCookie },
      payload: {
        title: 'Analisis Evaluasi Kebijakan Publik Berbasis Partisipasi Warga',
        author_name: 'Bambang Sudiro',
        identifier: '202409989',
        department: 'Administrasi Publik',
        degree: 'S1',
        year: 2024,
        abstract: 'Analisis mendalam mengenai peran partisipasi aktif warga dalam perumusan kebijakan daerah.',
        file_name: 'Skripsi_Bambang_Sudiro.docx',
      },
    });
    expect(createRes.statusCode).toBe(201);
    const thesisId = JSON.parse(createRes.payload).item.id;

    const dlRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/theses/${thesisId}/download`,
      headers: { cookie: adminCookie },
    });
    expect(dlRes.statusCode).toBe(200);
    expect(dlRes.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const rawBuf = dlRes.rawPayload;
    expect(rawBuf.subarray(0, 2).toString('ascii')).toBe('PK');
    const zip = new AdmZip(rawBuf);
    const entryNames = zip.getEntries().map((e) => e.entryName);
    expect(entryNames).toContain('word/document.xml');
  });

  // 4. SPSS CSV Export (UTF-8 BOM + CSV structure)
  it('SPSS CSV export has UTF-8 BOM and valid CSV columns', async () => {
    const spssRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/spss/practices',
      headers: { cookie: studentCookie },
      payload: {
        title: 'Uji Validitas Ekspor CSV',
        variable_name: 'Kualitas Pelayanan (X1)',
        questions: [
          { id: 'q1', code: 'X1_1', text: 'Kerapian loket pelayanan' },
          { id: 'q2', code: 'X1_2', text: 'Kecepatan respon petugas' },
        ],
      },
    });
    expect(spssRes.statusCode).toBe(201);
    const spssId = JSON.parse(spssRes.payload).item.id;

    const simRes = await app.inject({
      method: 'POST',
      url: `/api/v1/services/spss/practices/${spssId}/simulate`,
      headers: { cookie: studentCookie },
    });
    expect(simRes.statusCode).toBe(200);

    const csvRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/spss/practices/${spssId}/export/csv`,
      headers: { cookie: studentCookie },
    });
    expect(csvRes.statusCode).toBe(200);
    const csvStr = csvRes.payload;
    // Must start with UTF-8 BOM (0xFEFF) so Excel opens without mojibake
    expect(csvStr.charCodeAt(0)).toBe(0xFEFF);
    expect(csvStr).toContain('RespID,X1_1,X1_2');
    expect(csvStr).toContain('1,');
  });

  // 5. SPSS SPS Syntax Export
  it('SPSS SPS export contains valid IBM SPSS syntax and commands', async () => {
    const spssRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/spss/practices',
      headers: { cookie: studentCookie },
      payload: {
        title: 'Uji Validitas Syntax SPSS',
        variable_name: 'Disiplin Kerja (Y)',
        questions: [
          { id: 'q1', code: 'Y1', text: 'Ketepatan waktu kehadiran' },
          { id: 'q2', code: 'Y2', text: 'Penyelesaian tugas harian' },
        ],
      },
    });
    expect(spssRes.statusCode).toBe(201);
    const spssId = JSON.parse(spssRes.payload).item.id;

    const spsRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/spss/practices/${spssId}/export/sps`,
      headers: { cookie: studentCookie },
    });
    expect(spsRes.statusCode).toBe(200);
    const spsStr = spsRes.payload;
    expect(spsStr).toContain('VARIABLE LABELS');
    expect(spsStr).toContain('VALUE LABELS');
    expect(spsStr).toContain('VARIABLE LEVEL');
    expect(spsStr).toContain('RELIABILITY');
    expect(spsStr).toContain('EXECUTE.');
  });

  // 6. NVivo Transcript Export
  it('NVivo Transcript export contains autocoding heading markers (# and ##)', async () => {
    const nvRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/nvivo/practices',
      headers: { cookie: studentCookie },
      payload: {
        title: 'Uji Transkrip Autocoding',
        research_topic: 'Kebijakan Pelayanan Publik',
        questions: [
          { id: 'q1', code: 'WQ01', question: 'Bagaimana transparansi prosedur layanan?' },
        ],
      },
    });
    expect(nvRes.statusCode).toBe(201);
    const nvId = JSON.parse(nvRes.payload).item.id;

    const simRes = await app.inject({
      method: 'POST',
      url: `/api/v1/services/nvivo/practices/${nvId}/simulate`,
      headers: { cookie: studentCookie },
    });
    expect(simRes.statusCode).toBe(200);

    const txtRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/nvivo/practices/${nvId}/export/transcript`,
      headers: { cookie: studentCookie },
    });
    expect(txtRes.statusCode).toBe(200);
    const txtStr = txtRes.payload;
    expect(txtStr).toContain('# INFORMAN 1:');
    expect(txtStr).toContain('## WQ01 - Bagaimana transparansi prosedur layanan?');
    expect(txtStr).toContain('[JAWABAN]:');
  });

  // 7. NVivo Codebook CSV Export
  it('NVivo Codebook export has UTF-8 BOM and correct CSV structure', async () => {
    const nvRes = await app.inject({
      method: 'POST',
      url: '/api/v1/services/nvivo/practices',
      headers: { cookie: studentCookie },
      payload: {
        title: 'Uji Codebook CSV',
        research_topic: 'Tata Kelola',
        nodes: [
          { id: 'n1', code: 'THEME_TRANSPARANSI', name: 'Transparansi Informasi', description: 'Keterbukaan informasi publik' },
        ],
        questions: [
          { id: 'q1', code: 'WQ01', question: 'Pertanyaan', target_nodes: ['THEME_TRANSPARANSI'] },
        ],
      },
    });
    expect(nvRes.statusCode).toBe(201);
    const nvId = JSON.parse(nvRes.payload).item.id;

    const cbRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/nvivo/practices/${nvId}/export/codebook`,
      headers: { cookie: studentCookie },
    });
    expect(cbRes.statusCode).toBe(200);
    const cbStr = cbRes.payload;
    expect(cbStr.charCodeAt(0)).toBe(0xFEFF);
    expect(cbStr).toContain('Node Code,Node Name,Hierarchical Path,Description,Color,Associated Questions');
    expect(cbStr).toContain('THEME_TRANSPARANSI,"Transparansi Informasi"');
  });
});
