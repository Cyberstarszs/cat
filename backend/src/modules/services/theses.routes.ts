import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate, requireRoles } from '../../lib/authz.js';
import { AppError } from '../../lib/errors.js';
import { generateValidPdfBuffer, generateValidDocxBuffer } from './doc-export-helper.js';
import {
  listTheses,
  getThesisStats,
  getThesisById,
  createThesis,
  updateThesis,
  deleteThesis,
  extractAndSaveThesesArchive,
} from './theses.service.js';

const createThesisSchema = z.object({
  title: z.string().min(5).max(500),
  author_name: z.string().min(2).max(255),
  identifier: z.string().max(100).optional().nullable(),
  department: z.string().max(255).default('Administrasi Publik'),
  degree: z.literal('S1').default('S1'),
  year: z.number().int().min(1990).max(2100).default(new Date().getFullYear()),
  abstract: z.string().optional().nullable(),
  advisor: z.string().max(255).optional().nullable(),
  keywords: z.string().max(500).optional().nullable(),
  file_name: z.string().min(1),
  file_data: z.string().optional().nullable(),
  file_size_bytes: z.number().int().optional().default(0),
});

const updateThesisSchema = z.object({
  title: z.string().min(5).max(500).optional(),
  author_name: z.string().min(2).max(255).optional(),
  identifier: z.string().max(100).optional().nullable(),
  department: z.string().max(255).optional(),
  degree: z.literal('S1').optional(),
  year: z.number().int().min(1990).max(2100).optional(),
  abstract: z.string().optional().nullable(),
  advisor: z.string().max(255).optional().nullable(),
  keywords: z.string().max(500).optional().nullable(),
});

const uploadArchiveSchema = z.object({
  archive_data: z.string().min(10, 'Data arsip ZIP/RAR wajib disertakan.'),
  archive_name: z.string().min(1),
  default_department: z.string().optional(),
  default_degree: z.literal('S1').optional().default('S1'),
  default_year: z.number().int().optional(),
});

export const thesesRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // GET /services/theses (Admin only - Khusus Skripsi S1)
  fastify.get('/services/theses', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { search, department, year, cohort, angkatan } = request.query as {
        search?: string;
        department?: string;
        degree?: string;
        year?: string;
        cohort?: string;
        angkatan?: string;
      };

      const items = await listTheses({
        search,
        department,
        degree: 'S1',
        year: year ? parseInt(year, 10) : undefined,
        cohort: (cohort || angkatan)?.trim(),
      });
      return reply.send({ items });
    },
  });

  // GET /services/theses/stats (Admin only)
  fastify.get('/services/theses/stats', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (_request, reply) => {
      const stats = await getThesisStats();
      return reply.send({ stats });
    },
  });

  // GET /services/theses/:id (Admin only)
  fastify.get('/services/theses/:id', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const item = await getThesisById(id);
      return reply.send({ item });
    },
  });

  // GET /services/theses/:id/download (Admin only)
  fastify.get('/services/theses/:id/download', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await getThesisById(id);

    const filename = item.file_name || `Skripsi_${item.id}.pdf`;
    reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    if (item.file_data) {
      let mime = 'application/pdf';
      let buffer: Buffer;
      if (item.file_data.startsWith('data:')) {
        const parts = item.file_data.split(',');
        const detectedMime = parts[0].match(/:(.*?);/)?.[1];
        mime = detectedMime || (filename.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
        buffer = Buffer.from(parts[1], 'base64');
      } else {
        mime = filename.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf';
        buffer = Buffer.from(item.file_data, 'base64');
      }
      if (buffer.length > 64) {
        reply.type(mime);
        return reply.send(buffer);
      }
    }

    if (filename.toLowerCase().endsWith('.docx')) {
      const docxBuf = generateValidDocxBuffer({
        title: item.title,
        subtitle: `Repositori Ilmiah Mahasiswa S1 - Program Studi ${item.department} (${item.year})`,
        paragraphs: [
          `Penulis: ${item.author_name} (NIM/NPM: ${item.identifier || '-'})`,
          `Dosen Pembimbing: ${item.advisor || '-'}`,
          `Kata Kunci: ${item.keywords || '-'}`,
          '',
          '========================================================================',
          'ABSTRAK NASKAH SKRIPSI S1',
          '========================================================================',
          item.abstract || 'Abstrak naskah tersimpan resmi pada Repositori Digital FIA Universitas Madura.',
          '',
          'Catatan: Dokumen ini diterbitkan secara otomatis dari Repositori Ilmiah Resmi Fakultas Ilmu Administrasi Universitas Madura.',
        ],
      });
      reply.type('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      return reply.send(docxBuf);
    }

    const pdfBuf = await generateValidPdfBuffer({
      categoryLabel: 'REPOSITORI ILMIAH SKRIPSI S1',
      title: item.title,
      metadata: [
        { label: 'Penulis / Peneliti', value: `${item.author_name} (${item.identifier || '-'})` },
        { label: 'Program Studi', value: item.department },
        { label: 'Jenjang Akademik', value: item.degree },
        { label: 'Tahun Kelulusan', value: String(item.year) },
        { label: 'Dosen Pembimbing', value: item.advisor || '-' },
        { label: 'Kata Kunci', value: item.keywords || '-' },
      ],
      sections: [
        {
          heading: 'ABSTRAK NASKAH',
          body: item.abstract || 'Abstrak naskah terverifikasi pada Repositori Digital FIA Universitas Madura.',
        },
      ],
      footerText: `Repositori Skripsi S1 FIA UNIRA (Naskah ID: ${item.id}). Diterbitkan untuk referensi sivitas akademika.`,
    });

    reply.type('application/pdf');
    return reply.send(pdfBuf);
  },
});

  // POST /services/theses (Admin single upload)
  fastify.post('/services/theses', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const parsed = createThesisSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Data skripsi tidak valid.', parsed.error.format());
      }
      const created = await createThesis(parsed.data, request.user!.id);
      return reply.status(201).send({ item: created });
    },
  });

  // POST /services/theses/upload-archive (Admin bulk ZIP / RAR auto-extract upload)
  fastify.post('/services/theses/upload-archive', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const parsed = uploadArchiveSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Berkas arsip tidak valid.', parsed.error.format());
      }

      const result = await extractAndSaveThesesArchive(
        parsed.data.archive_data,
        parsed.data.archive_name,
        request.user!.id,
        {
          defaultDepartment: parsed.data.default_department,
          defaultDegree: parsed.data.default_degree,
          defaultYear: parsed.data.default_year,
        }
      );

      return reply.status(201).send({
        success: true,
        message: `Berhasil mengekstrak dan mengunggah ${result.saved_count} naskah skripsi dari arsip ${parsed.data.archive_name}.`,
        total_extracted: result.total_extracted,
        saved_count: result.saved_count,
        items: result.theses,
      });
    },
  });

  // PUT /services/theses/:id (Admin update metadata)
  fastify.put('/services/theses/:id', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = updateThesisSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_FAILED', 'Pembaruan data skripsi tidak valid.', parsed.error.format());
      }
      const updated = await updateThesis(id, parsed.data);
      return reply.send({ item: updated });
    },
  });

  // DELETE /services/theses/:id (Admin delete)
  fastify.delete('/services/theses/:id', {
    preHandler: [authenticate, requireRoles(['admin'])],
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      await deleteThesis(id);
      return reply.send({ success: true, message: 'Naskah skripsi berhasil dihapus.' });
    },
  });
};
