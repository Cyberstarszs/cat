import { describe, it, expect, beforeAll } from 'vitest';
import AdmZip from 'adm-zip';
import { buildApp } from '../../src/app.js';
import { pool } from '../../src/db/connection.js';

describe('Theses & Skripsi Repository Integration Tests', () => {
  let app: any;
  let adminCookie: string;
  let studentCookie: string;
  let createdThesisId: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();

    // 1. Login Admin
    const adminLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { username: 'admin@ac.id', password: 'AdminPassword123!' },
    });
    expect(adminLoginRes.statusCode).toBe(200);
    adminCookie = adminLoginRes.headers['set-cookie'] as string;

    // 2. Ensure test student
    const studentEmail = `student.theses.${Date.now()}@fia.kampus.ac.id`;
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.default.hash('Password123!', 10);
    const userRes = await pool.query(
      `INSERT INTO users (email, password_hash, role, status)
       VALUES ($1, $2, 'student', 'active')
       RETURNING id;`,
      [studentEmail, hash]
    );
    const studentId = userRes.rows[0].id;

    const uniqueNim = `2024${Date.now().toString().slice(-6)}`;
    await pool.query(
      `INSERT INTO student_profiles (user_id, identifier, full_name, institution)
       VALUES ($1, $2, 'Mahasiswa Penguji Tesis', 'FIA Universitas Madura');`,
      [studentId, uniqueNim]
    );

    const studentLoginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { username: studentEmail, password: 'Password123!' },
    });
    studentCookie = studentLoginRes.headers['set-cookie'] as string;
  });

  it('Admin can list theses and retrieve stats', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/services/theses',
      headers: { cookie: adminCookie },
    });
    expect(listRes.statusCode).toBe(200);
    const listData = JSON.parse(listRes.payload);
    expect(Array.isArray(listData.items)).toBe(true);
    expect(listData.items.length).toBeGreaterThanOrEqual(0);

    const statsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/services/theses/stats',
      headers: { cookie: adminCookie },
    });
    expect(statsRes.statusCode).toBe(200);
    const statsData = JSON.parse(statsRes.payload);
    expect(statsData.stats.total).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(statsData.stats.departments)).toBe(true);
  });

  it('Student CANNOT list theses or access repository stats (Admin only)', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/services/theses',
      headers: { cookie: studentCookie },
    });
    expect(listRes.statusCode).toBe(403);

    const statsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/services/theses/stats',
      headers: { cookie: studentCookie },
    });
    expect(statsRes.statusCode).toBe(403);
  });

  it('Admin can upload a single thesis document', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/services/theses',
      headers: { cookie: adminCookie },
      payload: {
        title: 'Analisis Akuntabilitas Pengelolaan Dana BOK Puskesmas di Pamekasan',
        author_name: 'Nurul Hidayati',
        identifier: '2021010101',
        department: 'Administrasi Publik',
        degree: 'S1',
        year: 2025,
        abstract: 'Penelitian mengenai transparansi dan akuntabilitas dana BOK bidang kesehatan masyarakat.',
        advisor: 'Dr. H. Subhan, M.Si',
        keywords: 'Akuntabilitas, Dana BOK, Pelayanan Kesehatan',
        file_name: 'Skripsi_2021010101_Nurul_Hidayati_Dana_BOK.pdf',
        file_data: 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp...',
        file_size_bytes: 1048576,
      },
    });

    expect(res.statusCode).toBe(201);
    const data = JSON.parse(res.payload);
    expect(data.item.title).toContain('Analisis Akuntabilitas');
    expect(data.item.degree).toBe('S1');
    createdThesisId = data.item.id;
  });

  it('Student CANNOT upload a single thesis (Admin only)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/services/theses',
      headers: { cookie: studentCookie },
      payload: {
        title: 'Percobaan Unggah Mahasiswa',
        author_name: 'Anonim',
        file_name: 'test.pdf',
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it('Admin can upload a ZIP archive containing multiple skripsi files and system extracts them automatically', async () => {
    // 1. Create in-memory zip archive with AdmZip
    const zip = new AdmZip();
    zip.addFile(
      '2021010050_Bayu_Pratama_Manajemen_Pelayanan_KTP_Elektronik.pdf',
      Buffer.from('PDF Content for Bayu Pratama')
    );
    zip.addFile(
      '2022020088_Rina_Wahyuni_Pengaruh_Inovasi_Produk_Batik_Madura.docx',
      Buffer.from('DOCX Content for Rina Wahyuni')
    );
    zip.addFile(
      'Skripsi_2023030015_Agus_Salim_Tata_Kelola_Pariwisata_Halal_Madura.pdf',
      Buffer.from('PDF Content for Agus Salim S1')
    );

    const zipBuffer = zip.toBuffer();
    const zipBase64 = `data:application/zip;base64,${zipBuffer.toString('base64')}`;

    // 2. Upload archive via API
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/services/theses/upload-archive',
      headers: { cookie: adminCookie },
      payload: {
        archive_name: 'Kumpulan_Skripsi_FIA_2025.zip',
        archive_data: zipBase64,
        default_department: 'Administrasi Publik',
        default_year: 2025,
      },
    });

    expect(res.statusCode).toBe(201);
    const data = JSON.parse(res.payload);
    expect(data.success).toBe(true);
    expect(data.total_extracted).toBe(3);
    expect(data.saved_count).toBe(3);

    // Verify smart metadata parsing (Semua dikonversi ke jenjang S1 Skripsi)
    const items = data.items;
    const itemPariwisata = items.find((i: any) => i.title.includes('Pariwisata'));
    expect(itemPariwisata).toBeDefined();
    expect(itemPariwisata.degree).toBe('S1');
    items.forEach((item: any) => {
      expect(item.degree).toBe('S1');
    });
  });

  it('Admin can download thesis document', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/v1/services/theses/${createdThesisId}/download`,
      headers: { cookie: adminCookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-disposition']).toContain('attachment');
  });

  it('Student CANNOT download thesis document (Admin only)', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/v1/services/theses/${createdThesisId}/download`,
      headers: { cookie: studentCookie },
    });
    expect(res.statusCode).toBe(403);
  });

  it('Admin can update thesis metadata', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: `/api/v1/services/theses/${createdThesisId}`,
      headers: { cookie: adminCookie },
      payload: {
        title: 'Analisis Akuntabilitas Pengelolaan Dana BOK Puskesmas (Edisi Revisi)',
        advisor: 'Prof. Dr. H. Zainuddin, M.Si',
      },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.item.title).toContain('(Edisi Revisi)');
    expect(data.item.advisor).toBe('Prof. Dr. H. Zainuddin, M.Si');
  });

  it('Admin can delete a thesis document', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v1/services/theses/${createdThesisId}`,
      headers: { cookie: adminCookie },
    });
    expect(res.statusCode).toBe(200);

    const getRes = await app.inject({
      method: 'GET',
      url: `/api/v1/services/theses/${createdThesisId}`,
      headers: { cookie: adminCookie },
    });
    expect(getRes.statusCode).toBe(404);
  });
});
