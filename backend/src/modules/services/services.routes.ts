function getMimeType(fileName: string, dataUrlMime?: string): string {
  if (dataUrlMime) return dataUrlMime;
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    case 'svg': return 'image/svg+xml';
    case 'pdf': return 'application/pdf';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'doc': return 'application/msword';
    default: return 'application/octet-stream';
  }
}

import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate, requireRoles } from '../../lib/authz.js';
import { AppError } from '../../lib/errors.js';
import { generateValidPdfBuffer, generateValidDocxBuffer } from './doc-export-helper.js';
import {
  listPolicyBriefs,
  getPolicyBriefById,
  createPolicyBrief,
  deletePolicyBrief,
  listNvivoResources,
  getNvivoResourceById,
  createNvivoResource,
  deleteNvivoResource,
  getStudentSpssPractices,
  getAllSpssPracticesAdmin,
  getSpssPracticeById,
  createSpssPractice,
  updateSpssPractice,
  deleteSpssPractice,
  simulateSpssRespondents,
  generateSpssCsv,
  generateSpssSyntax,
  getStudentNvivoPractices,
  getAllNvivoPracticesAdmin,
  getNvivoPracticeById,
  createNvivoPractice,
  updateNvivoPractice,
  deleteNvivoPractice,
  simulateNvivoInformants,
  generateNvivoAutocodeDoc,
  generateNvivoCodebookCsv,
  checkUserServiceAccess,
  listServiceUsersAccess,
  setUserServiceAccess,
  grantServiceAccessByIdentifier,
  batchSetServiceAccess,
} from './services.service.js';
import { pool } from '../../db/connection.js';
import { getUserServicesAccess } from '../auth/auth.service.js';

// Schemas
const createPolicyBriefSchema = z.object({
  title: z.string().min(1).max(255),
  sector: z.string().min(1).max(100),
  authors: z.string().min(1).max(255),
  institution: z.string().max(255).optional().nullable(),
  target_stakeholder: z.string().max(255).optional().nullable(),
  executive_summary: z.string().min(1),
  problem_statement: z.string().optional().nullable(),
  policy_options: z.string().optional().nullable(),
  recommendations: z.string().min(1),
  file_name: z.string().min(1).max(255),
  file_data: z.string().optional().nullable(),
  file_size_bytes: z.number().int().optional().nullable(),
});

const createNvivoResourceSchema = z.object({
  title: z.string().min(1).max(255),
  category: z.string().min(1).max(50),
  description: z.string().optional().nullable(),
  file_name: z.string().min(1).max(255),
  file_data: z.string().optional().nullable(),
  file_size_bytes: z.number().int().optional().nullable(),
});

const spssQuestionSchema = z.object({
  id: z.string().optional().nullable(),
  code: z.string().optional().nullable(),
  text: z.string().optional().nullable().default(''),
});

const spssRespondentSchema = z.object({
  id: z.string().optional().nullable(),
  values: z.record(z.string(), z.any()).optional().nullable().default({}),
});

const createSpssPracticeSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional().nullable(),
  variable_name: z.string().max(100).optional().nullable(),
  scale_min: z.coerce.number().int().default(1),
  scale_max: z.coerce.number().int().default(5),
  scale_labels: z.record(z.string(), z.string()).optional().nullable(),
  questions: z.array(spssQuestionSchema).default([]),
  respondents_data: z.array(spssRespondentSchema).optional().nullable().default([]),
  is_template: z.boolean().optional().nullable(),
}).refine((d) => d.scale_min < d.scale_max, {
  message: 'Skala minimum harus lebih kecil dari skala maksimum.',
  path: ['scale_min'],
});

const updateSpssPracticeSchema = z.object({
  title: z.string().min(1).max(255).optional().nullable(),
  description: z.string().optional().nullable(),
  variable_name: z.string().max(100).optional().nullable(),
  scale_min: z.coerce.number().int().optional().nullable(),
  scale_max: z.coerce.number().int().optional().nullable(),
  questions: z.array(spssQuestionSchema).optional().nullable(),
  respondents_data: z.array(spssRespondentSchema).optional().nullable(),
});

// NVivo Practice Schemas
const nvivoQuestionSchema = z.object({
  id: z.string().optional().nullable(),
  code: z.string().optional().nullable(),
  question: z.string().optional().nullable().default(''),
  objective: z.string().optional().nullable().default(''),
  target_nodes: z.array(z.string()).optional().nullable().default([]),
});

const nvivoNodeSchema = z.object({
  id: z.string().optional().nullable(),
  code: z.string().optional().nullable(),
  name: z.string().optional().nullable().default(''),
  description: z.string().optional().nullable().default(''),
  color: z.string().optional().nullable().default('#583682'),
});

const nvivoInformantSchema = z.object({
  id: z.string().optional().nullable(),
  name: z.string().optional().nullable().default(''),
  role: z.string().optional().nullable().default(''),
  institution: z.string().optional().nullable().default(''),
  answers: z.record(z.string(), z.any()).optional().nullable().default({}),
});

const createNvivoPracticeSchema = z.object({
  title: z.string().min(1).max(255),
  research_topic: z.string().max(255).optional().nullable(),
  description: z.string().optional().nullable(),
  target_informants: z.string().max(255).optional().nullable(),
  questions: z.array(nvivoQuestionSchema).optional().nullable().default([]),
  nodes: z.array(nvivoNodeSchema).optional().nullable().default([]),
  informants: z.array(nvivoInformantSchema).optional().nullable().default([]),
  is_template: z.boolean().optional().nullable(),
});

const updateNvivoPracticeSchema = z.object({
  title: z.string().min(1).max(255).optional().nullable(),
  research_topic: z.string().max(255).optional().nullable(),
  description: z.string().optional().nullable(),
  target_informants: z.string().max(255).optional().nullable(),
  questions: z.array(nvivoQuestionSchema).optional().nullable(),
  nodes: z.array(nvivoNodeSchema).optional().nullable(),
  informants: z.array(nvivoInformantSchema).optional().nullable(),
});

export const servicesRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // ==========================================
  // POLICY BRIEFS ENDPOINTS
  // ==========================================

  // GET /services/policy-briefs (Public / Auth)
  fastify.get('/services/policy-briefs', async (request, reply) => {
    const { search, sector } = request.query as { search?: string; sector?: string };
    const items = await listPolicyBriefs(search, sector);
    return reply.send({ items });
  });

  // GET /services/policy-briefs/:id
  fastify.get('/services/policy-briefs/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getPolicyBriefById(id);
    return reply.send({ item });
  });

  // POST /services/policy-briefs (Admin only)
  fastify.post('/services/policy-briefs', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const parsed = createPolicyBriefSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Data Policy Brief tidak valid.', parsed.error.format());
      }
      const created = await createPolicyBrief(parsed.data as any, request.user!.id);
      return reply.status(201).send({ item: created });
    },
  });

  // DELETE /services/policy-briefs/:id (Admin only)
  fastify.delete('/services/policy-briefs/:id', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await deletePolicyBrief(id);
      return reply.send({ success: true, message: 'Naskah Policy Brief berhasil dihapus.' });
    },
  });

  // GET /services/policy-briefs/:id/file (Inline view / Image display)
  fastify.get('/services/policy-briefs/:id/file', async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getPolicyBriefById(id);
    const filename = item.file_name || `Policy_Brief_${item.id}.pdf`;

    if (item.file_data) {
      let mime = 'application/pdf';
      let buffer: Buffer;
      if (item.file_data.startsWith('data:')) {
        const parts = item.file_data.split(',');
        const detectedMime = parts[0].match(/:(.*?);/)?.[1];
        mime = getMimeType(filename, detectedMime);
        buffer = Buffer.from(parts[1], 'base64');
      } else {
        mime = getMimeType(filename);
        buffer = Buffer.from(item.file_data, 'base64');
      }
      if (buffer.length > 64) {
        reply.header('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
        reply.type(mime);
        return reply.send(buffer);
      }
    }

    const pdfBuf = await generateValidPdfBuffer({
      categoryLabel: `POLICY BRIEF - ${item.sector.toUpperCase()}`,
      title: item.title,
      metadata: [
        { label: 'Tim Penulis / Peneliti', value: item.authors },
        { label: 'Institusi Penerbit', value: item.institution || 'Fakultas Ilmu Administrasi Universitas Madura' },
        { label: 'Pemangku Sasaran', value: item.target_stakeholder || 'Pemerintah Daerah' },
        { label: 'Sektor Kebijakan', value: item.sector },
      ],
      sections: [
        { heading: 'Ringkasan Eksekutif', body: item.executive_summary },
        { heading: 'Rekomendasi Kebijakan', body: item.recommendations },
      ],
      footerText: `Policy Brief Resmi FIA UNIRA (ID: ${item.id}). Hak Cipta Dilindungi Undang-Undang.`,
    });

    reply.header('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
    reply.type('application/pdf');
    return reply.send(pdfBuf);
  });

  // GET /services/policy-briefs/:id/download (Attachment download)
  fastify.get('/services/policy-briefs/:id/download', async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getPolicyBriefById(id);
    const filename = item.file_name || `Policy_Brief_${item.id}.pdf`;
    reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    if (item.file_data) {
      let mime = 'application/pdf';
      let buffer: Buffer;
      if (item.file_data.startsWith('data:')) {
        const parts = item.file_data.split(',');
        const detectedMime = parts[0].match(/:(.*?);/)?.[1];
        mime = getMimeType(filename, detectedMime);
        buffer = Buffer.from(parts[1], 'base64');
      } else {
        mime = getMimeType(filename);
        buffer = Buffer.from(item.file_data, 'base64');
      }
      if (buffer.length > 64) {
        reply.type(mime);
        return reply.send(buffer);
      }
    }

    const pdfBuf = await generateValidPdfBuffer({
      categoryLabel: `POLICY BRIEF - ${item.sector.toUpperCase()}`,
      title: item.title,
      metadata: [
        { label: 'Tim Penulis / Peneliti', value: item.authors },
        { label: 'Institusi Penerbit', value: item.institution || 'Fakultas Ilmu Administrasi Universitas Madura' },
        { label: 'Pemangku Sasaran', value: item.target_stakeholder || 'Pemerintah Daerah' },
        { label: 'Sektor Kebijakan', value: item.sector },
      ],
      sections: [
        { heading: 'Ringkasan Eksekutif', body: item.executive_summary },
        { heading: 'Rekomendasi Kebijakan', body: item.recommendations },
      ],
      footerText: `Policy Brief Resmi FIA UNIRA (ID: ${item.id}). Hak Cipta Dilindungi Undang-Undang.`,
    });

    reply.type('application/pdf');
    return reply.send(pdfBuf);
  });

  // ==========================================
  // NVIVO RESOURCES (ADMIN MATERI) ENDPOINTS
  // ==========================================

  // GET /services/nvivo-resources
  fastify.get('/services/nvivo-resources', async (request, reply) => {
    const { category } = request.query as { category?: string };
    const items = await listNvivoResources(category);
    return reply.send({ items });
  });

  // GET /services/nvivo-resources/:id
  fastify.get('/services/nvivo-resources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getNvivoResourceById(id);
    return reply.send({ item });
  });

  // POST /services/nvivo-resources (Admin only)
  fastify.post('/services/nvivo-resources', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const parsed = createNvivoResourceSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Data materi NVivo tidak valid.', parsed.error.format());
      }
      const created = await createNvivoResource(parsed.data as any, request.user!.id);
      return reply.status(201).send({ item: created });
    },
  });

  // DELETE /services/nvivo-resources/:id (Admin only)
  fastify.delete('/services/nvivo-resources/:id', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await deleteNvivoResource(id);
      return reply.send({ success: true, message: 'Materi NVivo berhasil dihapus.' });
    },
  });

  // GET /services/nvivo-resources/:id/download
  fastify.get('/services/nvivo-resources/:id/download', async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getNvivoResourceById(id);

    const filename = item.file_name || `NVivo_Resource_${item.id}.docx`;
    reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    if (item.file_data) {
      if (item.file_data.startsWith('data:')) {
        const parts = item.file_data.split(',');
        const mime = parts[0].match(/:(.*?);/)?.[1] || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const buffer = Buffer.from(parts[1], 'base64');
        if (buffer.length > 64) {
          reply.type(mime);
          return reply.send(buffer);
        }
      } else {
        const buffer = Buffer.from(item.file_data, 'base64');
        if (buffer.length > 64) {
          reply.type('application/octet-stream');
          return reply.send(buffer);
        }
      }
    }

    // If filename ends in .docx, return genuine, valid OpenXML DOCX
    if (filename.toLowerCase().endsWith('.docx')) {
      const docxBuf = generateValidDocxBuffer({
        title: item.title,
        subtitle: `Materi Laboratorium Kualitatif NVivo - ${item.category}`,
        paragraphs: [
          item.description || 'Format baku transkrip wawancara kualitatif standar NVivo.',
          '',
          '========================================================================',
          'FORMAT STANDAR TRANSKRIP WAWANCARA NVIVO (AUTO-CODE BY HEADING)',
          '========================================================================',
          '',
          '# INFORMAN 01: Kepala Sekolah / Pihak Pelaksana Kebijakan',
          '## WQ01 - Bagaimana alur koordinasi harian distribusi layanan?',
          '[Jawaban Informan]: Pengiriman logistik tiba tepat waktu dalam kondisi tersegel higienis. Petugas sekolah langsung melakukan verifikasi sebelum disalurkan.',
          '',
          '## WQ02 - Apa kendala teknis yang dihadapi di lapangan?',
          '[Jawaban Informan]: Kendala utama biasanya terkait sinkronisasi data penerima manfaat berkala, namun sejauh ini tertangani dengan koordinasi lintas sektor.',
          '',
          '# INFORMAN 02: Komite Sekolah / Perwakilan Orang Tua Siswa',
          '## WQ01 - Bagaimana partisipasi masyarakat dalam pengawasan mutu?',
          '[Jawaban Informan]: Kami secara aktif memantau dan memberikan masukan langsung demi memastikan kualitas layanan tetap terjaga prima.',
        ],
      });
      reply.type('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      return reply.send(docxBuf);
    }

    // If filename ends in .pdf, return genuine PDF
    if (filename.toLowerCase().endsWith('.pdf')) {
      const pdfBuf = await generateValidPdfBuffer({
        categoryLabel: `MATERI LABORATORIUM NVIVO - ${item.category.toUpperCase()}`,
        title: item.title,
        metadata: [
          { label: 'Kategori Materi', value: item.category },
          { label: 'Institusi', value: 'Laboratorium FIA UNIRA' },
        ],
        sections: [
          { heading: 'Deskripsi Materi', body: item.description },
        ],
      });
      reply.type('application/pdf');
      return reply.send(pdfBuf);
    }

    // Fallback plain text for .txt files
    reply.type('text/plain; charset=utf-8');
    return reply.send(
      `FORMAT STANDAR TRANSKRIP KUALITATIF NVIVO - FIA UNIVERSITAS MADURA\r\n\r\n` +
      `Materi: ${item.title}\r\nKategori: ${item.category}\r\n\r\n` +
      `INFORMASI NARASUMBER / INFORMAN:\r\n` +
      `- Kode Informan: INF_01\r\n` +
      `- Instansi: Pemerintah Daerah / Lembaga Layanan Publik\r\n\r\n` +
      `# INFORMAN 01: Kepala Sekolah\r\n` +
      `## WQ01 - Bagaimana implementasi kebijakan?\r\n` +
      `[Jawaban]: Koordinasi berjalan optimal dan akuntabel.\r\n`
    );
  });

  // ==========================================
  // SPSS PRACTICES ENDPOINTS
  // ==========================================

  // GET /services/spss/my-practices (Student / Auth)
  fastify.get('/services/spss/my-practices', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const hasAccess = await checkUserServiceAccess(request.user!.id, request.user!.role, 'spss');
      if (!hasAccess) {
        return reply.send({ items: [], has_access: false });
      }
      const items = await getStudentSpssPractices(request.user!.id);
      return reply.send({ items, has_access: true });
    },
  });

  // GET /services/spss/all-practices (Admin only monitoring)
  fastify.get('/services/spss/all-practices', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (_request, reply) => {
      const items = await getAllSpssPracticesAdmin();
      return reply.send({ items });
    },
  });

  // GET /services/spss/practices/:id
  fastify.get('/services/spss/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const item = await getSpssPracticeById(id, request.user!.id, isAdmin);
      return reply.send({ item });
    },
  });

  // POST /services/spss/practices
  fastify.post('/services/spss/practices', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const isAdmin = request.user!.role === 'admin';
      if (!isAdmin) {
        const hasAccess = await checkUserServiceAccess(request.user!.id, request.user!.role, 'spss');
        if (!hasAccess) {
          throw new AppError('FORBIDDEN', 'Akses laboratorium SPSS belum diizinkan oleh Administrator.');
        }
      }
      const parsed = createSpssPracticeSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Data instrumen SPSS tidak valid.', parsed.error.format());
      }
      const created = await createSpssPractice(parsed.data as any, request.user!.id, isAdmin);
      return reply.status(201).send({ item: created });
    },
  });

  // PUT /services/spss/practices/:id
  fastify.put('/services/spss/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = updateSpssPracticeSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Pembaruan data SPSS tidak valid.', parsed.error.format());
      }
      const isAdmin = request.user!.role === 'admin';
      const updated = await updateSpssPractice(id, parsed.data as any, request.user!.id, isAdmin);
      return reply.send({ item: updated });
    },
  });

  // DELETE /services/spss/practices/:id
  fastify.delete('/services/spss/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      await deleteSpssPractice(id, request.user!.id, isAdmin);
      return reply.send({ success: true, message: 'Instrumen latihan SPSS berhasil dihapus.' });
    },
  });

  // POST /services/spss/practices/:id/simulate (Simulate 30 respondents)
  fastify.post('/services/spss/practices/:id/simulate', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const { count } = (request.body || {}) as { count?: number };
      const isAdmin = request.user!.role === 'admin';
      const updated = await simulateSpssRespondents(id, count || 30, request.user!.id, isAdmin);
      return reply.send({
        item: updated,
        message: `Berhasil mengisi simulasi data ${updated.respondents_data.length} responden realistis.`,
      });
    },
  });

  // GET /services/spss/practices/:id/export/csv
  fastify.get('/services/spss/practices/:id/export/csv', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const practice = await getSpssPracticeById(id, request.user!.id, isAdmin);

      const csvContent = generateSpssCsv(practice);
      const filename = `SPSS_Data_${practice.variable_name || 'MBG'}_${id.substring(0, 8)}.csv`;

      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);
      return reply.send(csvContent);
    },
  });

  // GET /services/spss/practices/:id/export/sps (SPSS Syntax Script)
  fastify.get('/services/spss/practices/:id/export/sps', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const practice = await getSpssPracticeById(id, request.user!.id, isAdmin);

      const spsContent = generateSpssSyntax(practice);
      const filename = `SPSS_Syntax_${practice.variable_name || 'MBG'}_${id.substring(0, 8)}.sps`;

      reply.header('Content-Type', 'text/plain; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);
      return reply.send(spsContent);
    },
  });

  // ==========================================
  // NVIVO PRACTICES (STUDENT QUALITATIVE) ENDPOINTS
  // ==========================================

  // GET /services/nvivo/my-practices (Student / Auth)
  fastify.get('/services/nvivo/my-practices', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const hasAccess = await checkUserServiceAccess(request.user!.id, request.user!.role, 'nvivo');
      if (!hasAccess) {
        return reply.send({ items: [], has_access: false });
      }
      const items = await getStudentNvivoPractices(request.user!.id);
      return reply.send({ items, has_access: true });
    },
  });

  // GET /services/nvivo/all-practices (Admin only monitoring)
  fastify.get('/services/nvivo/all-practices', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (_request, reply) => {
      const items = await getAllNvivoPracticesAdmin();
      return reply.send({ items });
    },
  });

  // GET /services/nvivo/practices/:id
  fastify.get('/services/nvivo/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const item = await getNvivoPracticeById(id, request.user!.id, isAdmin);
      return reply.send({ item });
    },
  });

  // POST /services/nvivo/practices
  fastify.post('/services/nvivo/practices', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const isAdmin = request.user!.role === 'admin';
      if (!isAdmin) {
        const hasAccess = await checkUserServiceAccess(request.user!.id, request.user!.role, 'nvivo');
        if (!hasAccess) {
          throw new AppError('FORBIDDEN', 'Akses laboratorium NVivo belum diizinkan oleh Administrator.');
        }
      }
      const parsed = createNvivoPracticeSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Data latihan kualitatif NVivo tidak valid.', parsed.error.format());
      }
      const created = await createNvivoPractice(parsed.data as any, request.user!.id, isAdmin);
      return reply.status(201).send({ item: created });
    },
  });

  // PUT /services/nvivo/practices/:id
  fastify.put('/services/nvivo/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = updateNvivoPracticeSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Pembaruan data kualitatif NVivo tidak valid.', parsed.error.format());
      }
      const isAdmin = request.user!.role === 'admin';
      const updated = await updateNvivoPractice(id, parsed.data as any, request.user!.id, isAdmin);
      return reply.send({ item: updated });
    },
  });

  // DELETE /services/nvivo/practices/:id
  fastify.delete('/services/nvivo/practices/:id', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      await deleteNvivoPractice(id, request.user!.id, isAdmin);
      return reply.send({ success: true, message: 'Instrumen latihan kualitatif NVivo berhasil dihapus.' });
    },
  });

  // POST /services/nvivo/practices/:id/simulate (Simulate 3 realistic informants)
  fastify.post('/services/nvivo/practices/:id/simulate', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const updated = await simulateNvivoInformants(id, request.user!.id, isAdmin);
      return reply.send({
        item: updated,
        message: `Berhasil menyusun narasi simulasi transkrip untuk ${updated.informants.length} informan realistis.`,
      });
    },
  });

  // GET /services/nvivo/practices/:id/export/transcript (NVivo Autocoding Heading Format)
  fastify.get('/services/nvivo/practices/:id/export/transcript', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const practice = await getNvivoPracticeById(id, request.user!.id, isAdmin);

      const docText = generateNvivoAutocodeDoc(practice);
      const filename = `Transkrip_NVivo_Autocode_${id.substring(0, 8)}.txt`;

      reply.header('Content-Type', 'text/plain; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);
      return reply.send(docText);
    },
  });

  // GET /services/nvivo/practices/:id/export/codebook (NVivo Codebook CSV)
  fastify.get('/services/nvivo/practices/:id/export/codebook', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const isAdmin = request.user!.role === 'admin';
      const practice = await getNvivoPracticeById(id, request.user!.id, isAdmin);

      const csvContent = generateNvivoCodebookCsv(practice);
      const filename = `Codebook_NVivo_${id.substring(0, 8)}.csv`;

      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);
      return reply.send(csvContent);
    },
  });

  // ==========================================
  // SERVICE ACCESS PERMISSIONS (SPSS & NVIVO)
  // ==========================================

  // GET /services/my-access (Authenticated: get current user lab access status)
  fastify.get('/services/my-access', {
    preHandler: [authenticate],
    handler: async (request, reply) => {
      const user = request.user!;
      const access = await getUserServicesAccess(user.id, user.role);
      return reply.send(access);
    },
  });

  // GET /services/permissions (Admin only: list students with lab access status)
  fastify.get('/services/permissions', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { service, search } = request.query as any;
      const users = await listServiceUsersAccess(service, search);
      return reply.send({ users });
    },
  });

  // POST /services/permissions/toggle (Admin only: toggle individual student access)
  fastify.post('/services/permissions/toggle', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const body = request.body as any;
      if (!body.user_id || !body.service) {
        throw new AppError('VALIDATION_FAILED', 'User ID dan jenis layanan wajib disertakan.');
      }
      if (body.service !== 'spss' && body.service !== 'nvivo') {
        throw new AppError('VALIDATION_FAILED', 'Jenis layanan harus berupa "spss" atau "nvivo".');
      }
      await setUserServiceAccess(body.user_id, body.service, Boolean(body.granted), request.user!.id);
      return reply.send({
        success: true,
        message: body.granted ? 'Izin akses berhasil diberikan.' : 'Izin akses berhasil dicabut.',
      });
    },
  });

  // POST /services/permissions/grant-by-identifier (Admin only: grant access by NIM / email)
  fastify.post('/services/permissions/grant-by-identifier', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const body = request.body as any;
      if (!body.identifier || !body.service) {
        throw new AppError('VALIDATION_FAILED', 'NIM/Email dan jenis layanan wajib disertakan.');
      }
      if (body.service !== 'spss' && body.service !== 'nvivo') {
        throw new AppError('VALIDATION_FAILED', 'Jenis layanan harus berupa "spss" atau "nvivo".');
      }
      const targetUser = await grantServiceAccessByIdentifier(body.identifier, body.service, request.user!.id);
      return reply.send({
        success: true,
        message: `Izin akses ${body.service.toUpperCase()} berhasil diberikan kepada ${targetUser.full_name || targetUser.email}.`,
        user: targetUser,
      });
    },
  });

  // POST /services/permissions/batch (Admin only: batch grant or revoke)
  fastify.post('/services/permissions/batch', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const body = request.body as any;
      if (!body.user_ids || !body.service) {
        throw new AppError('VALIDATION_FAILED', 'Daftar User ID dan layanan wajib disertakan.');
      }
      if (body.service !== 'spss' && body.service !== 'nvivo') {
        throw new AppError('VALIDATION_FAILED', 'Jenis layanan harus berupa "spss" atau "nvivo".');
      }
      await batchSetServiceAccess(body.user_ids, body.service, Boolean(body.granted), request.user!.id);
      return reply.send({
        success: true,
        message: `Izin akses massal ${body.service.toUpperCase()} berhasil diperbarui.`,
      });
    },
  });
};