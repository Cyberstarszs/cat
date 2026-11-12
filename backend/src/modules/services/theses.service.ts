import AdmZip from 'adm-zip';
import { createExtractorFromData } from 'node-unrar-js';
import { pool } from '../../db/connection.js';
import { AppError } from '../../lib/errors.js';

export interface ThesisDTO {
  title: string;
  author_name: string;
  identifier?: string | null;
  department?: string;
  degree?: 'S1';
  year?: number;
  abstract?: string | null;
  advisor?: string | null;
  keywords?: string | null;
  file_name: string;
  file_data?: string | null;
  file_size_bytes?: number;
  file_format?: string;
}

export interface ListThesesFilters {
  search?: string;
  department?: string;
  degree?: string;
  year?: number;
  cohort?: string;
}

// ============================================================================
// HELPER: SMART FILENAME METADATA PARSER (KHUSUS SKRIPSI S1)
// ============================================================================
export function parseThesisMetadata(
  fileName: string,
  defaultDept = 'Administrasi Publik',
  defaultDegree: 'S1' = 'S1',
  defaultYear = new Date().getFullYear()
) {
  // Strip extension and normalize delimiters for reliable word-boundary matching
  const cleanBase = fileName.replace(/\.[^/.]+$/, '').trim();
  const normalized = cleanBase.replace(/[_]+/g, ' ').trim();

  // Detect Year (e.g., 2024, 2025, 2026)
  const yearMatch = normalized.match(/\b(20[1-3][0-9])\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : defaultYear;

  // Jenjang pendidikan khusus Sarjana (S1)
  const degree: 'S1' = 'S1';

  // Detect Department (Khusus Program Studi S1 FIA: Administrasi Publik / Administrasi Bisnis)
  let department = defaultDept;
  if (/bisnis/i.test(normalized)) {
    department = 'Administrasi Bisnis';
  } else {
    department = 'Administrasi Publik';
  }

  // Detect NIM (6-12 consecutive digits)
  const nimMatch = normalized.match(/\b(\d{7,12})\b/);
  const identifier = nimMatch ? nimMatch[1] : null;

  // Split tokens to extract Author and Title
  // Common patterns:
  // "Skripsi_2021010045_Ahmad Fauzi_Evaluasi Kebijakan MBG"
  // "2021010045 - Ahmad Fauzi - Evaluasi Kebijakan MBG"
  let tokens = cleanBase.split(/[-_]+/).map((t) => t.trim()).filter(Boolean);

  // Remove generic prefixes like "Skripsi", "Tesis", "Draft", or year if alone
  tokens = tokens.filter(
    (t) => !/^(skripsi|tesis|draft|naskah|final|revisi|\d{4})$/i.test(t)
  );

  let authorName = 'Mahasiswa FIA';
  let title = cleanBase.replace(/[_]+/g, ' ').trim();

  if (tokens.length >= 2) {
    // If first token is NIM, the second token is typically Author, rest is Title
    if (tokens[0] === identifier && tokens.length >= 3) {
      authorName = tokens[1];
      title = tokens.slice(2).join(' ');
    } else if (tokens[0] === identifier && tokens.length === 2) {
      title = tokens[1];
    } else {
      authorName = tokens[0];
      title = tokens.slice(1).join(' ');
    }
  }

  // Final cleanup on Title
  title = title.replace(/\s+/g, ' ').trim();
  if (title.length < 5) {
    title = cleanBase.replace(/[_]+/g, ' ').trim();
  }

  return {
    title,
    author_name: authorName,
    identifier,
    department,
    degree,
    year,
  };
}

// ============================================================================
// DATABASE OPERATIONS
// ============================================================================

export async function listTheses(filters: ListThesesFilters = {}) {
  let query = `
    SELECT id, title, author_name, identifier, department, degree, year,
           abstract, advisor, keywords, file_name, file_size_bytes, file_format,
           created_at, updated_at
    FROM theses
    WHERE degree = 'S1'
  `;
  const params: any[] = [];

  if (filters.search && filters.search.trim()) {
    params.push(`%${filters.search.trim().toLowerCase()}%`);
    query += ` AND (
      LOWER(title) LIKE $${params.length} OR
      LOWER(author_name) LIKE $${params.length} OR
      LOWER(COALESCE(identifier, '')) LIKE $${params.length} OR
      LOWER(COALESCE(advisor, '')) LIKE $${params.length} OR
      LOWER(COALESCE(keywords, '')) LIKE $${params.length}
    )`;
  }

  if (filters.department && filters.department.trim()) {
    params.push(filters.department.trim());
    query += ` AND department = $${params.length}`;
  }

  if (filters.year && !isNaN(Number(filters.year))) {
    params.push(Number(filters.year));
    query += ` AND year = $${params.length}`;
  }

  if (filters.cohort && filters.cohort.trim() && filters.cohort !== 'all') {
    params.push(filters.cohort.trim());
    query += ` AND LEFT(COALESCE(identifier, ''), 4) = $${params.length}`;
  }

  query += ` ORDER BY year DESC, created_at DESC;`;

  const { rows } = await pool.query(query, params);
  return rows;
}

export async function getThesisStats() {
  const { rows } = await pool.query(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*)::int AS total_s1
    FROM theses
    WHERE degree = 'S1';
  `);

  const deptRows = await pool.query(`
    SELECT department, COUNT(*)::int AS count
    FROM theses
    GROUP BY department
    ORDER BY count DESC;
  `);

  const yearRows = await pool.query(`
    SELECT DISTINCT year
    FROM theses
    ORDER BY year DESC;
  `);

  const cohortRows = await pool.query(`
    SELECT DISTINCT LEFT(identifier, 4) AS cohort
    FROM theses
    WHERE identifier IS NOT NULL AND identifier ~ '^[0-9]{4}'
    ORDER BY cohort DESC;
  `);

  return {
    ...rows[0],
    departments: deptRows.rows,
    years: yearRows.rows.map((r) => r.year),
    cohorts: cohortRows.rows.map((r) => r.cohort),
  };
}

export async function getThesisById(id: string) {
  const { rows } = await pool.query(`SELECT * FROM theses WHERE id = $1;`, [id]);
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Naskah skripsi tidak ditemukan.');
  }
  return rows[0];
}

export async function createThesis(dto: ThesisDTO, userId?: string) {
  const ext = dto.file_name.split('.').pop()?.toLowerCase() || 'pdf';
  const format = ['pdf', 'docx', 'doc'].includes(ext) ? ext : 'pdf';

  const { rows } = await pool.query(
    `INSERT INTO theses (
      title, author_name, identifier, department, degree, year,
      abstract, advisor, keywords, file_name, file_data, file_size_bytes,
      file_format, uploaded_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *;`,
    [
      dto.title.trim(),
      dto.author_name.trim(),
      dto.identifier?.trim() || null,
      dto.department?.trim() || 'Administrasi Publik',
      dto.degree || 'S1',
      dto.year || new Date().getFullYear(),
      dto.abstract?.trim() || null,
      dto.advisor?.trim() || null,
      dto.keywords?.trim() || null,
      dto.file_name,
      dto.file_data || null,
      dto.file_size_bytes || 0,
      format,
      userId || null,
    ]
  );
  return rows[0];
}

export async function updateThesis(id: string, dto: Partial<ThesisDTO>) {
  await getThesisById(id);

  const { rows } = await pool.query(
    `UPDATE theses
     SET title = COALESCE($1, title),
         author_name = COALESCE($2, author_name),
         identifier = COALESCE($3, identifier),
         department = COALESCE($4, department),
         degree = COALESCE($5, degree),
         year = COALESCE($6, year),
         abstract = COALESCE($7, abstract),
         advisor = COALESCE($8, advisor),
         keywords = COALESCE($9, keywords),
         updated_at = now()
     WHERE id = $10
     RETURNING *;`,
    [
      dto.title ? dto.title.trim() : null,
      dto.author_name ? dto.author_name.trim() : null,
      dto.identifier !== undefined ? (dto.identifier?.trim() || null) : null,
      dto.department ? dto.department.trim() : null,
      dto.degree || null,
      dto.year || null,
      dto.abstract !== undefined ? (dto.abstract?.trim() || null) : null,
      dto.advisor !== undefined ? (dto.advisor?.trim() || null) : null,
      dto.keywords !== undefined ? (dto.keywords?.trim() || null) : null,
      id,
    ]
  );
  return rows[0];
}

export async function deleteThesis(id: string) {
  await getThesisById(id);
  await pool.query(`DELETE FROM theses WHERE id = $1;`, [id]);
  return { success: true };
}

// ============================================================================
// AUTOMATIC ZIP / RAR ARCHIVE EXTRACTION AND BATCH IMPORT
// ============================================================================
export async function extractAndSaveThesesArchive(
  archiveBase64: string,
  archiveFileName: string,
  userId?: string,
  options: {
    defaultDepartment?: string;
    defaultDegree?: 'S1';
    defaultYear?: number;
  } = {}
) {
  // Clean base64 header if present
  let cleanBase64 = archiveBase64;
  if (cleanBase64.includes(',')) {
    cleanBase64 = cleanBase64.split(',')[1];
  }

  if (!cleanBase64 || cleanBase64.trim().length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Data arsip ZIP/RAR kosong atau tidak valid.');
  }

  const archiveBuffer = Buffer.from(cleanBase64, 'base64');
  if (archiveBuffer.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Berkas arsip tidak berisi data atau rusak.');
  }

  const ext = archiveFileName.split('.').pop()?.toLowerCase();

  const extractedFiles: { fileName: string; buffer: Buffer; size: number }[] = [];

  if (ext === 'rar') {
    // Extract using node-unrar-js
    try {
      const arrayBuffer = archiveBuffer.buffer.slice(
        archiveBuffer.byteOffset,
        archiveBuffer.byteOffset + archiveBuffer.byteLength
      );
      const extractor = await createExtractorFromData({ data: arrayBuffer });
      const extracted = extractor.extract({});
      for (const file of extracted.files) {
        if (file.fileHeader.flags.directory) continue;
        const entryName = file.fileHeader.name;
        const basename = entryName.split(/[/\\]/).pop() || '';
        if (!basename || basename.startsWith('.') || entryName.includes('__MACOSX')) continue;

        const fileExt = basename.split('.').pop()?.toLowerCase() || '';
        if (!['pdf', 'docx', 'doc', 'rtf'].includes(fileExt)) continue;

        if (file.extraction) {
          const buf = Buffer.from(file.extraction);
          if (buf.length > 0) {
            extractedFiles.push({ fileName: basename, buffer: buf, size: buf.length });
          }
        }
      }
    } catch (err: any) {
      throw new AppError(
        'VALIDATION_FAILED',
        `Gagal mengekstrak berkas RAR: ${err.message}. Pastikan berkas tidak rusak atau terproteksi password.`
      );
    }
  } else {
    // Default to AdmZip for .zip archives
    try {
      const zip = new AdmZip(archiveBuffer);
      const zipEntries = zip.getEntries();

      for (const entry of zipEntries) {
        if (entry.isDirectory) continue;
        const entryName = entry.entryName;
        const basename = entry.name || entryName.split(/[/\\]/).pop() || '';
        if (!basename || basename.startsWith('.') || entryName.includes('__MACOSX')) continue;

        const fileExt = basename.split('.').pop()?.toLowerCase() || '';
        if (!['pdf', 'docx', 'doc', 'rtf'].includes(fileExt)) continue;

        const buf = entry.getData();
        if (buf.length > 0) {
          extractedFiles.push({ fileName: basename, buffer: buf, size: buf.length });
        }
      }
    } catch (err: any) {
      throw new AppError(
        'VALIDATION_FAILED',
        `Gagal mengekstrak berkas ZIP: ${err.message}. Pastikan berkas berformat .zip standar.`
      );
    }
  }

  if (extractedFiles.length === 0) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Tidak ditemukan berkas dokumen skripsi valid (.pdf, .docx, .doc) di dalam arsip ZIP/RAR yang diunggah.'
    );
  }

  // Batch insert extracted documents (Khusus Skripsi S1)
  const savedTheses: any[] = [];
  for (const item of extractedFiles) {
    const meta = parseThesisMetadata(
      item.fileName,
      options.defaultDepartment,
      'S1',
      options.defaultYear
    );

    const fileExt = item.fileName.split('.').pop()?.toLowerCase() || 'pdf';
    const mime =
      fileExt === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const fileDataUri = `data:${mime};base64,${item.buffer.toString('base64')}`;

    const created = await createThesis(
      {
        title: meta.title,
        author_name: meta.author_name,
        identifier: meta.identifier,
        department: meta.department,
        degree: 'S1',
        year: meta.year,
        abstract: `Arsip naskah skripsi mahasiswa Program Studi ${meta.department} Fakultas Ilmu Administrasi Universitas Madura.`,
        advisor: null,
        keywords: `${meta.department}, Skripsi S1, Mahasiswa FIA UNIRA`,
        file_name: item.fileName,
        file_data: fileDataUri,
        file_size_bytes: item.size,
        file_format: fileExt,
      },
      userId
    );

    savedTheses.push(created);
  }

  return {
    total_extracted: extractedFiles.length,
    saved_count: savedTheses.length,
    theses: savedTheses,
  };
}
