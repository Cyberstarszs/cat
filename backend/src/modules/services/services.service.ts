import { pool } from '../../db/connection.js';
import { AppError } from '../../lib/errors.js';

export interface PolicyBriefDTO {
  title: string;
  sector: string;
  authors: string;
  institution?: string;
  target_stakeholder?: string;
  executive_summary: string;
  problem_statement?: string;
  policy_options?: string;
  recommendations: string;
  file_name: string;
  file_data?: string; // Base64 or plain string
  file_size_bytes?: number;
}

export interface NvivoResourceDTO {
  title: string;
  category: string;
  description: string;
  file_name: string;
  file_data?: string;
  file_size_bytes?: number;
}

export interface SpssQuestion {
  id: string;
  code: string;
  text: string;
}

export interface SpssRespondentRow {
  id: string;
  values: Record<string, number>;
}

export interface SpssPracticeDTO {
  title: string;
  description?: string;
  variable_name?: string;
  scale_min?: number;
  scale_max?: number;
  scale_labels?: Record<string, string>;
  questions: SpssQuestion[];
  respondents_data?: SpssRespondentRow[];
  is_template?: boolean;
}

export interface NvivoQuestionItem {
  id: string;
  code: string;
  question: string;
  objective?: string;
  target_nodes?: string[];
}

export interface NvivoInformantItem {
  id: string;
  name: string;
  role: string;
  institution?: string;
  answers: Record<string, string>;
}

export interface NvivoNodeItem {
  id: string;
  code: string;
  name: string;
  description: string;
  color?: string;
}

export interface NvivoPracticeDTO {
  title: string;
  research_topic?: string;
  description?: string;
  target_informants?: string;
  questions?: NvivoQuestionItem[];
  informants?: NvivoInformantItem[];
  nodes?: NvivoNodeItem[];
  is_template?: boolean;
}

// ==========================================
// 1. POLICY BRIEF SERVICES
// ==========================================

export async function listPolicyBriefs(search?: string, sector?: string) {
  let query = `
    SELECT id, title, sector, authors, institution, target_stakeholder,
           executive_summary, recommendations, file_name, file_size_bytes,
           created_at, updated_at
    FROM policy_briefs
    WHERE 1=1
  `;
  const params: any[] = [];

  if (sector && sector.trim() !== '') {
    params.push(sector);
    query += ` AND sector = $${params.length}`;
  }

  if (search && search.trim() !== '') {
    params.push(`%${search.trim().toLowerCase()}%`);
    query += ` AND (LOWER(title) LIKE $${params.length} OR LOWER(authors) LIKE $${params.length} OR LOWER(executive_summary) LIKE $${params.length})`;
  }

  query += ` ORDER BY created_at DESC;`;

  const { rows } = await pool.query(query, params);
  return rows;
}

export async function getPolicyBriefById(id: string) {
  const { rows } = await pool.query(
    `SELECT * FROM policy_briefs WHERE id = $1;`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Naskah Policy Brief tidak ditemukan.');
  }
  return rows[0];
}

export async function createPolicyBrief(dto: PolicyBriefDTO, userId: string) {
  const { rows } = await pool.query(
    `INSERT INTO policy_briefs (
      title, sector, authors, institution, target_stakeholder,
      executive_summary, problem_statement, policy_options, recommendations,
      file_name, file_data, file_size_bytes, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING id, title, sector, authors, file_name, created_at;`,
    [
      dto.title,
      dto.sector,
      dto.authors,
      dto.institution || 'Fakultas Ilmu Administrasi Universitas Madura',
      dto.target_stakeholder || 'Pemerintah Kabupaten Pamekasan / OPD Terkait',
      dto.executive_summary,
      dto.problem_statement || null,
      dto.policy_options || null,
      dto.recommendations,
      dto.file_name,
      dto.file_data || null,
      dto.file_size_bytes || (dto.file_data ? Buffer.byteLength(dto.file_data, 'utf8') : 0),
      userId,
    ]
  );
  return rows[0];
}

export async function deletePolicyBrief(id: string) {
  const { rowCount } = await pool.query(
    `DELETE FROM policy_briefs WHERE id = $1;`,
    [id]
  );
  if (!rowCount || rowCount === 0) {
    throw new AppError('NOT_FOUND', 'Naskah Policy Brief tidak ditemukan.');
  }
  return { success: true };
}

// ==========================================
// 2. NVIVO LABORATORY RESOURCES (ADMIN MATERI)
// ==========================================

export async function listNvivoResources(category?: string) {
  let query = `
    SELECT id, title, category, description, file_name, file_size_bytes,
           created_at, updated_at
    FROM nvivo_resources
    WHERE 1=1
  `;
  const params: any[] = [];

  if (category && category.trim() !== '') {
    params.push(category);
    query += ` AND category = $${params.length}`;
  }

  query += ` ORDER BY created_at ASC;`;

  const { rows } = await pool.query(query, params);
  return rows;
}

export async function getNvivoResourceById(id: string) {
  const { rows } = await pool.query(
    `SELECT * FROM nvivo_resources WHERE id = $1;`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Materi/Template NVivo tidak ditemukan.');
  }
  return rows[0];
}

export async function createNvivoResource(dto: NvivoResourceDTO, userId: string) {
  const { rows } = await pool.query(
    `INSERT INTO nvivo_resources (
      title, category, description, file_name, file_data, file_size_bytes, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, title, category, file_name, created_at;`,
    [
      dto.title,
      dto.category,
      dto.description,
      dto.file_name,
      dto.file_data || null,
      dto.file_size_bytes || 0,
      userId,
    ]
  );
  return rows[0];
}

export async function deleteNvivoResource(id: string) {
  const { rowCount } = await pool.query(
    `DELETE FROM nvivo_resources WHERE id = $1;`,
    [id]
  );
  if (!rowCount || rowCount === 0) {
    throw new AppError('NOT_FOUND', 'Materi NVivo tidak ditemukan.');
  }
  return { success: true };
}

// ==========================================
// 3. SPSS LABORATORY PRACTICES
// ==========================================

export async function getStudentSpssPractices(userId: string) {
  const { rows } = await pool.query(
    `SELECT id, user_id, title, description, variable_name,
            scale_min, scale_max, is_template,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(questions) = 'array' THEN questions ELSE '[]'::jsonb END), 0) AS question_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(respondents_data) = 'array' THEN respondents_data ELSE '[]'::jsonb END), 0) AS respondent_count,
            created_at, updated_at
     FROM spss_practices
     WHERE user_id = $1 OR is_template = true
     ORDER BY is_template DESC, updated_at DESC;`,
    [userId]
  );
  return rows;
}

export async function getAllSpssPracticesAdmin() {
  const { rows } = await pool.query(
    `SELECT p.id, p.user_id, p.title, p.description, p.variable_name,
            p.scale_min, p.scale_max, p.is_template,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(p.questions) = 'array' THEN p.questions ELSE '[]'::jsonb END), 0) AS question_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(p.respondents_data) = 'array' THEN p.respondents_data ELSE '[]'::jsonb END), 0) AS respondent_count,
            p.created_at, p.updated_at,
            u.email AS user_email,
            sp.full_name, sp.identifier
     FROM spss_practices p
     LEFT JOIN users u ON p.user_id = u.id
     LEFT JOIN student_profiles sp ON u.id = sp.user_id
     ORDER BY p.is_template DESC, p.updated_at DESC;`
  );
  return rows;
}

export async function getSpssPracticeById(id: string, userId?: string, isAdmin = false) {
  const { rows } = await pool.query(
    `SELECT * FROM spss_practices WHERE id = $1;`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Instrumen latihan SPSS tidak ditemukan.');
  }
  const practice = rows[0];

  if (!practice.is_template && !isAdmin && userId && practice.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda tidak memiliki akses ke berkas latihan ini.');
  }

  return practice;
}

export async function createSpssPractice(dto: SpssPracticeDTO, userId: string, isAdmin = false) {
  const sanitizedQuestions = (dto.questions || []).map((q, idx) => ({
    id: q.id || `q_${idx + 1}`,
    code: q.code || `VAR${String(idx + 1).padStart(3, '0')}`,
    text: q.text || `Butir Indikator ${idx + 1}`,
  }));

  const { rows } = await pool.query(
    `INSERT INTO spss_practices (
      user_id, title, description, variable_name,
      scale_min, scale_max, scale_labels, questions,
      respondents_data, is_template
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *;`,
    [
      isAdmin && dto.is_template ? null : userId,
      dto.title,
      dto.description || null,
      dto.variable_name || 'VAR',
      dto.scale_min || 1,
      dto.scale_max || 5,
      JSON.stringify(dto.scale_labels || {
        "1": "Sangat Tidak Setuju / Sangat Tidak Puas",
        "2": "Tidak Setuju / Kurang Puas",
        "3": "Cukup / Netral",
        "4": "Setuju / Puas",
        "5": "Sangat Setuju / Sangat Puas"
      }),
      JSON.stringify(sanitizedQuestions),
      JSON.stringify(dto.respondents_data || []),
      isAdmin ? Boolean(dto.is_template) : false,
    ]
  );
  return rows[0];
}

export async function updateSpssPractice(
  id: string,
  dto: Partial<SpssPracticeDTO>,
  userId: string,
  isAdmin = false
) {
  const existing = await getSpssPracticeById(id, userId, isAdmin);

  if (!isAdmin && existing.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda hanya dapat mengubah data latihan milik sendiri.');
  }

  let questions = existing.questions;
  if (dto.questions) {
    questions = dto.questions.map((q, idx) => ({
      id: q.id || `q_${idx + 1}`,
      code: q.code || `VAR${String(idx + 1).padStart(3, '0')}`,
      text: q.text || `Butir Indikator ${idx + 1}`,
    }));
  }

  let respondents = existing.respondents_data;
  if (dto.respondents_data !== undefined) {
    respondents = (dto.respondents_data || []).map((r, idx) => ({
      id: r.id || `Resp_${String(idx + 1).padStart(2, '0')}`,
      values: r.values || {},
    }));
  }

  const { rows } = await pool.query(
    `UPDATE spss_practices
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         variable_name = COALESCE($3, variable_name),
         scale_min = COALESCE($4, scale_min),
         scale_max = COALESCE($5, scale_max),
         questions = COALESCE($6, questions),
         respondents_data = COALESCE($7, respondents_data),
         updated_at = now()
     WHERE id = $8
     RETURNING *;`,
    [
      dto.title ?? null,
      dto.description !== undefined ? dto.description : null,
      dto.variable_name ?? null,
      dto.scale_min ?? null,
      dto.scale_max ?? null,
      dto.questions ? JSON.stringify(questions) : null,
      dto.respondents_data !== undefined ? JSON.stringify(respondents) : null,
      id,
    ]
  );
  return rows[0];
}

export async function deleteSpssPractice(id: string, userId: string, isAdmin = false) {
  const existing = await getSpssPracticeById(id, userId, isAdmin);
  if (!isAdmin && existing.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda tidak berhak menghapus data latihan ini.');
  }

  await pool.query(`DELETE FROM spss_practices WHERE id = $1;`, [id]);
  return { success: true };
}

// SIMULATE RESPONDENTS QUICKLY (Realistic Likert simulation with bounds protection)
export async function simulateSpssRespondents(id: string, count = 30, userId: string, isAdmin = false) {
  const practice = await getSpssPracticeById(id, userId, isAdmin);
  const questions: SpssQuestion[] = practice.questions || [];

  if (questions.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Tambahkan minimal 1 butir pertanyaan sebelum mengisi data simulasi responden.');
  }

  const safeCount = Math.max(1, Math.min(Number(count) || 30, 1000));
  const simulatedRows: SpssRespondentRow[] = [];
  const min = practice.scale_min || 1;
  const max = practice.scale_max || 5;

  for (let i = 1; i <= safeCount; i++) {
    const rowId = `Resp_${String(i).padStart(2, '0')}`;
    const values: Record<string, number> = {};

    for (const q of questions) {
      const rand = Math.random();
      let val: number;
      if (min === 1 && max === 5) {
        if (rand < 0.08) val = 1;
        else if (rand < 0.20) val = 2;
        else if (rand < 0.45) val = 3;
        else if (rand < 0.80) val = 4;
        else val = 5;
      } else {
        const range = Math.max(1, max - min);
        val = Math.round(min + range * (0.35 + Math.random() * 0.65));
      }

      values[q.code] = Math.max(min, Math.min(max, val));
    }

    simulatedRows.push({ id: rowId, values });
  }

  const { rows } = await pool.query(
    `UPDATE spss_practices
     SET respondents_data = $1,
         updated_at = now()
     WHERE id = $2
     RETURNING *;`,
    [JSON.stringify(simulatedRows), id]
  );
  return rows[0];
}

// EXPORT TO IBM SPSS COMPATIBLE FORMATS
export function generateSpssCsv(practice: any): string {
  const questions: SpssQuestion[] = practice.questions || [];
  const respondents: SpssRespondentRow[] = practice.respondents_data || [];

  const headers = ['RespID', ...questions.map((q) => q.code), 'TOTAL'];
  const lines: string[] = [headers.join(',')];

  respondents.forEach((r, idx) => {
    let rowSum = 0;
    const itemValues = questions.map((q) => {
      const val = r.values?.[q.code];
      const num = val !== undefined && val !== null ? Number(val) : 3;
      rowSum += num;
      return String(num);
    });
    const rowId = r.id || `Resp_${String(idx + 1).padStart(2, '0')}`;
    const rowValues = [rowId, ...itemValues, String(rowSum)];
    lines.push(rowValues.join(','));
  });

  return '\uFEFF' + lines.join('\r\n');
}

export function generateSpssSyntax(practice: any): string {
  const questions: SpssQuestion[] = practice.questions || [];
  if (questions.length === 0) return '* No variables defined.';

  const firstVar = (questions[0].code || 'VAR01').trim().replace(/[^a-zA-Z0-9_]/g, '_');
  const lastVar = (questions[questions.length - 1].code || 'VAR01').trim().replace(/[^a-zA-Z0-9_]/g, '_');
  const varRange = firstVar === lastVar ? firstVar : `${firstVar} TO ${lastVar}`;

  let sps = `* ==========================================================================\n`;
  sps += `* SINTAKS OTOMATIS IBM SPSS STATISTICS - FIA UNIVERSITAS MADURA\n`;
  sps += `* Topik Riset: ${(practice.title || 'Instrumen Penelitian').replace(/[\r\n]+/g, ' ')}\n`;
  sps += `* Digenerate secara otomatis oleh LOGIC: Leadership, Governance Innovation, & Connectifity FIA UNIRA\n`;
  sps += `* ==========================================================================\n\n`;

  // 1. VARIABLE LABELS
  sps += `* 1. Definisi Label Pertanyaan (Variable View -> Label).\n`;
  sps += `VARIABLE LABELS\n`;
  questions.forEach((q, idx) => {
    const isLast = idx === questions.length - 1;
    const safeCode = (q.code || `VAR${idx + 1}`).trim().replace(/[^a-zA-Z0-9_]/g, '_');
    const cleanText = (q.text || `Item ${idx + 1}`).replace(/[\r\n]+/g, ' ').replace(/'/g, "''").trim();
    sps += `  ${safeCode} '${cleanText}'${isLast ? '.' : ''}\n`;
  });
  sps += `\n`;

  // 2. VALUE LABELS
  sps += `* 2. Definisi Keterangan Skala Nilai (Variable View -> Values).\n`;
  sps += `VALUE LABELS\n`;
  sps += `  ${varRange}\n`;
  if (practice.scale_labels && typeof practice.scale_labels === 'object' && Object.keys(practice.scale_labels).length > 0) {
    const labelEntries = Object.entries(practice.scale_labels);
    labelEntries.forEach(([val, lbl], lIdx) => {
      const isLastLabel = lIdx === labelEntries.length - 1;
      const cleanLbl = String(lbl).replace(/[\r\n]+/g, ' ').replace(/'/g, "''").trim();
      sps += `  ${val} '${cleanLbl}'${isLastLabel ? '.' : ''}\n`;
    });
  } else {
    sps += `  1 'Sangat Tidak Setuju / Sangat Tidak Puas'\n`;
    sps += `  2 'Tidak Setuju / Kurang Puas'\n`;
    sps += `  3 'Cukup / Netral'\n`;
    sps += `  4 'Setuju / Puas'\n`;
    sps += `  5 'Sangat Setuju / Sangat Puas'.\n`;
  }
  sps += `\n`;

  // 3. VARIABLE LEVEL
  sps += `* 3. Pengaturan Skala Pengukuran (Measure -> Scale).\n`;
  sps += `VARIABLE LEVEL\n`;
  sps += `  ${varRange} (SCALE)\n`;
  sps += `  TOTAL (SCALE).\n\n`;

  // 4. RELIABILITY ANALYSIS (CRONBACH'S ALPHA)
  sps += `* 4. Uji Reliabilitas Cronbach''s Alpha (Scale -> Reliability Analysis).\n`;
  sps += `RELIABILITY\n`;
  sps += `  /VARIABLES=${varRange}\n`;
  sps += `  /SCALE('Instrumen Penelitian') ALL\n`;
  sps += `  /MODEL=ALPHA\n`;
  sps += `  /SUMMARY=TOTAL.\n\n`;

  // 5. EXECUTE
  sps += `* 5. Eksekusi Perintah.\n`;
  sps += `EXECUTE.\n`;

  return sps;
}

// ==========================================
// 4. NVIVO PRACTICES (LATIHAN KUALITATIF & CODING MAHASISWA)
// ==========================================

export async function getStudentNvivoPractices(userId: string) {
  const { rows } = await pool.query(
    `SELECT id, user_id, title, research_topic, description, target_informants,
            is_template,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(questions) = 'array' THEN questions ELSE '[]'::jsonb END), 0) AS question_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(informants) = 'array' THEN informants ELSE '[]'::jsonb END), 0) AS informant_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(nodes) = 'array' THEN nodes ELSE '[]'::jsonb END), 0) AS node_count,
            created_at, updated_at
     FROM nvivo_practices
     WHERE user_id = $1 OR is_template = true
     ORDER BY is_template DESC, updated_at DESC;`,
    [userId]
  );
  return rows;
}

export async function getAllNvivoPracticesAdmin() {
  const { rows } = await pool.query(
    `SELECT p.id, p.user_id, p.title, p.research_topic, p.description, p.target_informants,
            p.is_template,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(p.questions) = 'array' THEN p.questions ELSE '[]'::jsonb END), 0) AS question_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(p.informants) = 'array' THEN p.informants ELSE '[]'::jsonb END), 0) AS informant_count,
            COALESCE(jsonb_array_length(CASE WHEN jsonb_typeof(p.nodes) = 'array' THEN p.nodes ELSE '[]'::jsonb END), 0) AS node_count,
            p.created_at, p.updated_at,
            u.email AS user_email,
            sp.full_name, sp.identifier
     FROM nvivo_practices p
     LEFT JOIN users u ON p.user_id = u.id
     LEFT JOIN student_profiles sp ON u.id = sp.user_id
     ORDER BY p.is_template DESC, p.updated_at DESC;`
  );
  return rows;
}

export async function getNvivoPracticeById(id: string, userId?: string, isAdmin = false) {
  const { rows } = await pool.query(
    `SELECT * FROM nvivo_practices WHERE id = $1;`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Instrumen latihan kualitatif NVivo tidak ditemukan.');
  }
  const practice = rows[0];

  if (!practice.is_template && !isAdmin && userId && practice.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda tidak memiliki akses ke berkas latihan ini.');
  }

  return practice;
}

export async function createNvivoPractice(dto: NvivoPracticeDTO, userId: string, isAdmin = false) {
  const sanitizedQuestions = (dto.questions || []).map((q, idx) => ({
    id: q.id || `nq_${idx + 1}`,
    code: q.code || `Q${String(idx + 1).padStart(2, '0')}`,
    question: q.question || `Pertanyaan Wawancara ${idx + 1}`,
    objective: q.objective || '',
    target_nodes: q.target_nodes || [],
  }));

  const sanitizedNodes = (dto.nodes || []).map((n, idx) => ({
    id: n.id || `node_${idx + 1}`,
    code: n.code || `TEMA${String(idx + 1).padStart(2, '0')}`,
    name: n.name || `Tema Koding ${idx + 1}`,
    description: n.description || '',
    color: n.color || '#583682',
  }));

  const sanitizedInformants = (dto.informants || []).map((inf, idx) => ({
    id: inf.id || `inf_${String(idx + 1).padStart(2, '0')}`,
    name: inf.name || `Informan ${idx + 1}`,
    role: inf.role || 'Narasumber',
    institution: inf.institution || '',
    answers: inf.answers || {},
  }));

  const { rows } = await pool.query(
    `INSERT INTO nvivo_practices (
      user_id, title, research_topic, description, target_informants,
      questions, nodes, informants, is_template
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;`,
    [
      isAdmin && dto.is_template ? null : userId,
      dto.title,
      dto.research_topic || 'Kebijakan Publik',
      dto.description || null,
      dto.target_informants || 'Informan Terkait',
      JSON.stringify(sanitizedQuestions),
      JSON.stringify(sanitizedNodes),
      JSON.stringify(sanitizedInformants),
      isAdmin ? Boolean(dto.is_template) : false,
    ]
  );
  return rows[0];
}

export async function updateNvivoPractice(
  id: string,
  dto: Partial<NvivoPracticeDTO>,
  userId: string,
  isAdmin = false
) {
  const existing = await getNvivoPracticeById(id, userId, isAdmin);

  if (!isAdmin && existing.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda hanya dapat mengubah data latihan milik sendiri.');
  }

  let questions = existing.questions;
  if (dto.questions) {
    questions = dto.questions.map((q, idx) => ({
      id: q.id || `nq_${idx + 1}`,
      code: q.code || `Q${String(idx + 1).padStart(2, '0')}`,
      question: q.question || `Pertanyaan Wawancara ${idx + 1}`,
      objective: q.objective || '',
      target_nodes: q.target_nodes || [],
    }));
  }

  let nodes = existing.nodes;
  if (dto.nodes) {
    nodes = dto.nodes.map((n, idx) => ({
      id: n.id || `node_${idx + 1}`,
      code: n.code || `TEMA${String(idx + 1).padStart(2, '0')}`,
      name: n.name || `Tema Koding ${idx + 1}`,
      description: n.description || '',
      color: n.color || '#583682',
    }));
  }

  let informants = existing.informants;
  if (dto.informants) {
    informants = dto.informants.map((inf, idx) => ({
      id: inf.id || `inf_${String(idx + 1).padStart(2, '0')}`,
      name: inf.name || `Informan ${idx + 1}`,
      role: inf.role || 'Narasumber',
      institution: inf.institution || '',
      answers: inf.answers || {},
    }));
  }

  const { rows } = await pool.query(
    `UPDATE nvivo_practices
     SET title = COALESCE($1, title),
         research_topic = COALESCE($2, research_topic),
         description = COALESCE($3, description),
         target_informants = COALESCE($4, target_informants),
         questions = COALESCE($5, questions),
         nodes = COALESCE($6, nodes),
         informants = COALESCE($7, informants),
         updated_at = now()
     WHERE id = $8
     RETURNING *;`,
    [
      dto.title ?? null,
      dto.research_topic ?? null,
      dto.description ?? null,
      dto.target_informants ?? null,
      dto.questions ? JSON.stringify(questions) : null,
      dto.nodes ? JSON.stringify(nodes) : null,
      dto.informants !== undefined ? JSON.stringify(informants) : null,
      id,
    ]
  );
  return rows[0];
}

export async function deleteNvivoPractice(id: string, userId: string, isAdmin = false) {
  const existing = await getNvivoPracticeById(id, userId, isAdmin);
  if (!isAdmin && existing.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'Anda tidak berhak menghapus data latihan ini.');
  }

  await pool.query(`DELETE FROM nvivo_practices WHERE id = $1;`, [id]);
  return { success: true };
}

// REALISTIC QUALITATIVE INFORMANTS SIMULATION (CONTEXT-AWARE QUALITATIVE METHODOLOGY)
export async function simulateNvivoInformants(id: string, userId: string, isAdmin = false) {
  const practice = await getNvivoPracticeById(id, userId, isAdmin);
  const questions: NvivoQuestionItem[] = practice.questions || [];

  if (questions.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Tambahkan minimal 1 butir pertanyaan wawancara sebelum menghasilkan simulasi transkrip.');
  }

  const topic = practice.research_topic || 'Tata Kelola & Pelayanan Publik';
  const targetInfo = practice.target_informants || 'Pimpinan Instansi, Petugas Layanan, Pengguna Layanan';

  // Jika mahasiswa telah mendaftarkan informan sendiri, gunakan informan tersebut.
  // Jika belum ada, buat 3 informan representatif sesuai topik riset administrasi.
  let targetInformants: { id: string; name: string; role: string; institution: string }[] = [];

  if (Array.isArray(practice.informants) && practice.informants.length > 0) {
    targetInformants = practice.informants.map((inf: any, idx: number) => ({
      id: inf.id || `inf_${String(idx + 1).padStart(2, '0')}`,
      name: inf.name || `Informan ${idx + 1}`,
      role: inf.role || (idx === 0 ? 'Pimpinan / Pengambil Kebijakan' : idx === 1 ? 'Staf Teknis / Pelaksana' : 'Pengguna Layanan / Masyarakat'),
      institution: inf.institution || 'Instansi Terkait',
    }));
  } else {
    targetInformants = [
      {
        id: 'inf_01',
        name: 'Informan 1 (Unsur Pimpinan / Pembuat Kebijakan)',
        role: 'Pimpinan Unit Kerja / Pengambil Kebijakan',
        institution: 'Instansi Pemerintah / Penyelenggara',
      },
      {
        id: 'inf_02',
        name: 'Informan 2 (Unsur Pelaksana Teknis / Frontline)',
        role: 'Aparatur Pelaksana / Staf Operasional',
        institution: 'Unit Pelaksana Teknis Daerah',
      },
      {
        id: 'inf_03',
        name: 'Informan 3 (Unsur Penerima Manfaat / Publik)',
        role: 'Masyarakat / Pengguna Layanan / Stakeholder',
        institution: 'Unsur Penerima Layanan Publik',
      },
    ];
  }

  const simulatedInformants: NvivoInformantItem[] = targetInformants.map((inf, iIdx) => {
    const answers: Record<string, string> = {};

    questions.forEach((q) => {
      const qText = q.question.trim();
      const objText = q.objective ? ` Dalam kaitan ${q.objective.toLowerCase()},` : '';

      if (iIdx === 0) {
        // Perspektif Pimpinan / Regulasi / Perencanaan
        answers[q.code] = `Dari perspektif kebijakan dan kepemimpinan terkait "${qText}", kami senantiasa berpedoman pada standar operasional prosedur (SOP) dan indikator kinerja utama.${objText} Kami menyelenggarakan evaluasi koordinasi secara berkala guna memastikan alokasi sumber daya dan komitmen pelayanan berjalan efektif dan akuntabel bagi masyarakat.`;
      } else if (iIdx === 1) {
        // Perspektif Staf Teknis / Operasional Lapangan
        answers[q.code] = `Menanggapi hal mengenai "${qText}", di tingkat pelaksana teknis harian kami langsung berinteraksi dengan alur kerja dan sistem penunjang.${objText} Kesiapan infrastruktur dan kolaborasi antar-staf menjadi penentu utama dalam menyelesaikan hambatan administratif di lapangan agar pelayanan tepat waktu dan transparan.`;
      } else {
        // Perspektif Penerima Manfaat / Pengguna Layanan / Stakeholder
        answers[q.code] = `Berdasarkan pengalaman kami secara langsung terkait "${qText}", kami merasakan adanya kemudahan akses dan kejelasan tata tertib layanan.${objText} Kami mengapresiasi keterbukaan komunikasi petugas dan ketersediaan saluran aduan, sembari berharap konsistensi kualitas ini terus dipertahankan secara berkelanjutan.`;
      }
    });

    return {
      id: inf.id,
      name: inf.name,
      role: inf.role,
      institution: inf.institution,
      answers,
    };
  });

  const { rows } = await pool.query(
    `UPDATE nvivo_practices
     SET informants = $1,
         updated_at = now()
     WHERE id = $2
     RETURNING *;`,
    [JSON.stringify(simulatedInformants), id]
  );
  return rows[0];
}

// EXPORT TO NVIVO AUTO-CODING TRANSCRIPT FORMAT
export function generateNvivoAutocodeDoc(practice: any): string {
  const questions: NvivoQuestionItem[] = practice.questions || [];
  const informants: NvivoInformantItem[] = practice.informants || [];
  const nodes: NvivoNodeItem[] = practice.nodes || [];

  let text = '================================================================================\r\n';
  text += 'DOKUMEN TRANSKRIP WAWANCARA KUALITATIF (SIAP IMPOR KE SOFTWARE NVIVO)\r\n';
  text += `Proyek Riset : ${practice.title}\r\n`;
  text += `Topik Riset  : ${practice.research_topic || 'Tata Kelola & Kebijakan Publik'}\r\n`;
  text += 'Institusi    : Fakultas Ilmu Administrasi Universitas Madura (FIA UNIRA)\r\n';
  text += 'Panduan Impor: Gunakan Wizard Auto Code pada NVivo (Berdasarkan Gaya Paragraf/Heading)\r\n';
  text += '               Heading 1 (#) = Menghasilkan Node Kasus / Informan\r\n';
  text += '               Heading 2 (##) = Menghasilkan Node Tema / Butir Pertanyaan\r\n';
  text += '================================================================================\r\n\r\n';

  text += '[DAFTAR TEMA KODING (NODES HIERARKI)]:\r\n';
  nodes.forEach((n) => {
    text += `- [${n.code}] ${n.name}: ${n.description || '-'}\r\n`;
  });
  text += '\r\n--------------------------------------------------------------------------------\r\n\r\n';

  informants.forEach((inf, idx) => {
    text += `# INFORMAN ${idx + 1}: ${inf.name} (${inf.role}${inf.institution ? ` - ${inf.institution}` : ''})\r\n\r\n`;

    questions.forEach((q) => {
      text += `## ${q.code} - ${q.question}\r\n`;
      if (q.objective) {
        text += `(Fokus Penelitian: ${q.objective})\r\n`;
      }
      const answer = inf.answers?.[q.code] || '(Informan tidak memberikan tanggapan spesifik pada butir ini)';
      text += `[JAWABAN]:\r\n${answer}\r\n\r\n`;
    });

    text += '================================================================================\r\n\r\n';
  });

  return text;
}

// EXPORT CODEBOOK CSV (NVIVO 12/14/RELEASE 1 READY)
export function generateNvivoCodebookCsv(practice: any): string {
  const nodes: NvivoNodeItem[] = practice.nodes || [];
  const questions: NvivoQuestionItem[] = practice.questions || [];

  const headers = ['Node Code', 'Node Name', 'Hierarchical Path', 'Description', 'Color', 'Associated Questions'];
  const lines = [headers.join(',')];

  nodes.forEach((n) => {
    const linkedQs = questions
      .filter((q) => (q.target_nodes || []).includes(n.code))
      .map((q) => q.code)
      .join('; ');

    const cleanDesc = `"${(n.description || '').replace(/"/g, '""')}"`;
    const cleanName = `"${n.name.replace(/"/g, '""')}"`;
    const cleanPath = `"${practice.research_topic || 'Penelitian'}\\${n.name.replace(/"/g, '""')}"`;

    const row = [n.code, cleanName, cleanPath, cleanDesc, n.color || '#3B82F6', `"${linkedQs}"`];
    lines.push(row.join(','));
  });

  return '\uFEFF' + lines.join('\r\n');
}

// ============================================================================
// SERVICE ACCESS PERMISSIONS (SPSS & NVIVO ACCESS CONTROL BY ADMIN)
// ============================================================================

export async function checkUserServiceAccess(
  userId: string,
  role: string,
  serviceKey: 'spss' | 'nvivo'
): Promise<boolean> {
  if (role === 'admin') return true;

  const { rows } = await pool.query(
    `SELECT is_allowed FROM service_access_permissions WHERE user_id = $1 AND service_key = $2;`,
    [userId, serviceKey]
  );
  if (rows.length > 0) {
    return Boolean(rows[0].is_allowed);
  }

  // Jika akun peserta umum, default belum diizinkan (membutuhkan persetujuan admin)
  if (role === 'umum') {
    return false;
  }

  // Jika role = student/mahasiswa, pastikan bukan berstatus umum dari identitas profil
  const profileRes = await pool.query(
    `SELECT identifier, institution FROM student_profiles WHERE user_id = $1;`,
    [userId]
  );
  if (profileRes.rows.length > 0) {
    const p = profileRes.rows[0];
    if (
      (p.institution && p.institution.toLowerCase().trim() === 'umum') ||
      (p.identifier && p.identifier.toUpperCase().startsWith('UMUM'))
    ) {
      return false;
    }
  }

  // Default mahasiswa (non-umum) = diizinkan semua langsung
  return true;
}

export async function listServiceUsersAccess(serviceKey?: 'spss' | 'nvivo', search?: string) {
  let query = `
    SELECT 
      u.id AS user_id,
      u.email,
      u.role,
      u.status,
      sp.identifier,
      sp.full_name,
      sp.institution,
      COALESCE(
        (SELECT sap.is_allowed FROM service_access_permissions sap WHERE sap.user_id = u.id AND sap.service_key = 'spss'),
        CASE 
          WHEN u.role = 'umum' OR LOWER(COALESCE(sp.institution, '')) = 'umum' OR UPPER(COALESCE(sp.identifier, '')) LIKE 'UMUM%' THEN false 
          ELSE true 
        END
      ) AS can_access_spss,
      COALESCE(
        (SELECT sap.is_allowed FROM service_access_permissions sap WHERE sap.user_id = u.id AND sap.service_key = 'nvivo'),
        CASE 
          WHEN u.role = 'umum' OR LOWER(COALESCE(sp.institution, '')) = 'umum' OR UPPER(COALESCE(sp.identifier, '')) LIKE 'UMUM%' THEN false 
          ELSE true 
        END
      ) AS can_access_nvivo,
      (SELECT granted_at FROM service_access_permissions sap WHERE sap.user_id = u.id AND sap.service_key = $1) AS granted_at
    FROM users u
    LEFT JOIN student_profiles sp ON sp.user_id = u.id
    WHERE u.deleted_at IS NULL AND u.role IN ('student', 'mahasiswa', 'umum')
  `;
  const params: any[] = [serviceKey || 'nvivo'];

  if (search && search.trim() !== '') {
    params.push(`%${search.trim().toLowerCase()}%`);
    query += ` AND (LOWER(u.email) LIKE $${params.length} OR LOWER(COALESCE(sp.identifier, '')) LIKE $${params.length} OR LOWER(COALESCE(sp.full_name, '')) LIKE $${params.length})`;
  }

  query += ` ORDER BY sp.full_name ASC NULLS LAST, u.created_at DESC;`;
  const { rows } = await pool.query(query, params);
  return rows;
}

export async function setUserServiceAccess(
  userId: string,
  serviceKey: 'spss' | 'nvivo',
  granted: boolean,
  adminId: string
) {
  await pool.query(
    `INSERT INTO service_access_permissions (user_id, service_key, is_allowed, granted_by, granted_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id, service_key) 
     DO UPDATE SET is_allowed = EXCLUDED.is_allowed, granted_by = EXCLUDED.granted_by, granted_at = now();`,
    [userId, serviceKey, granted, adminId]
  );
}

export async function grantServiceAccessByIdentifier(
  identifier: string,
  serviceKey: 'spss' | 'nvivo',
  adminId: string
) {
  const trimmed = identifier.trim();
  const lowerTrimmed = trimmed.toLowerCase();
  const { rows } = await pool.query(
    `SELECT u.id, u.email, sp.identifier, sp.full_name
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     WHERE u.deleted_at IS NULL
       AND (
         LOWER(u.email) = $1 
         OR LOWER(COALESCE(sp.identifier, '')) = $1
         OR LOWER(u.email) LIKE $2
         OR LOWER(COALESCE(sp.identifier, '')) LIKE $2
       )
     ORDER BY 
       CASE 
         WHEN LOWER(u.email) = $1 OR LOWER(COALESCE(sp.identifier, '')) = $1 THEN 1 
         ELSE 2 
       END
     LIMIT 1;`,
    [lowerTrimmed, `%${lowerTrimmed}%`]
  );

  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', `Pengguna dengan NIM atau email "${identifier}" tidak ditemukan.`);
  }

  const targetUser = rows[0];
  await pool.query(
    `INSERT INTO service_access_permissions (user_id, service_key, is_allowed, granted_by, granted_at)
     VALUES ($1, $2, true, $3, now())
     ON CONFLICT (user_id, service_key) 
     DO UPDATE SET is_allowed = true, granted_by = EXCLUDED.granted_by, granted_at = now();`,
    [targetUser.id, serviceKey, adminId]
  );

  return targetUser;
}

export async function batchSetServiceAccess(
  userIds: string[],
  serviceKey: 'spss' | 'nvivo',
  granted: boolean,
  adminId: string
) {
  if (!Array.isArray(userIds) || userIds.length === 0) return;
  for (const uid of userIds) {
    await pool.query(
      `INSERT INTO service_access_permissions (user_id, service_key, is_allowed, granted_by, granted_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (user_id, service_key) 
       DO UPDATE SET is_allowed = EXCLUDED.is_allowed, granted_by = EXCLUDED.granted_by, granted_at = now();`,
      [uid, serviceKey, granted, adminId]
    );
  }
}

