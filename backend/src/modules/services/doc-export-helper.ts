import PDFDocument from 'pdfkit';
import AdmZip from 'adm-zip';

export interface PdfDocumentOptions {
  categoryLabel?: string;
  title: string;
  institution?: string;
  metadata?: { label: string; value: string }[];
  sections?: { heading: string; body: string }[];
  footerText?: string;
}

export function generateValidPdfBuffer(opts: PdfDocumentOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Faculty & University Banner
    doc.fontSize(15).font('Helvetica-Bold').fillColor('#583682').text('FAKULTAS ILMU ADMINISTRASI (FIA)', { align: 'center' });
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#24212b').text('UNIVERSITAS MADURA', { align: 'center' });
    doc.moveDown(0.4);
    doc.fontSize(8.5).font('Helvetica').fillColor('#706a7c').text('Jl. Raya Panglegur KM 3.5, Pamekasan, Madura, Jawa Timur 69317', { align: 'center' });
    doc.moveDown(0.8);
    doc.strokeColor('#583682').lineWidth(1.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(1.2);

    // Category / Eyebrow
    if (opts.categoryLabel) {
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#583682').text(opts.categoryLabel.toUpperCase(), { align: 'left' });
      doc.moveDown(0.4);
    }

    // Document Title
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#24212b').text(opts.title, { align: 'left', lineGap: 3 });
    doc.moveDown(1);

    // Metadata Table
    if (opts.metadata && opts.metadata.length > 0) {
      doc.strokeColor('#e6e1eb').lineWidth(0.5).rect(50, doc.y, 495, (opts.metadata.length * 16) + 12).fillAndStroke('#faf9fc', '#e6e1eb');
      doc.y += 8;
      opts.metadata.forEach((m) => {
        doc.x = 60;
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#583682').text(m.label.padEnd(22, ' '), { continued: true });
        doc.font('Helvetica').fillColor('#24212b').text(`: ${m.value}`);
      });
      doc.moveDown(1.5);
    }

    // Content Sections
    if (opts.sections && opts.sections.length > 0) {
      opts.sections.forEach((sec) => {
        doc.x = 50;
        doc.fontSize(10.5).font('Helvetica-Bold').fillColor('#583682').text(sec.heading.toUpperCase());
        doc.moveDown(0.4);
        doc.fontSize(9.5).font('Helvetica').fillColor('#333333').text(sec.body, { align: 'justify', lineGap: 4 });
        doc.moveDown(1.2);
      });
    }

    // Official Footer
    doc.moveDown(1.5);
    doc.strokeColor('#e6e1eb').lineWidth(0.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.5);
    const footer = opts.footerText || `Dokumen resmi diterbitkan dari Portal Layanan Akademik FIA UNIRA. Diunduh pada: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
    doc.fontSize(8).font('Helvetica').fillColor('#888888').text(footer, { align: 'center' });

    doc.end();
  });
}

export function generateValidDocxBuffer(opts: { title: string; subtitle?: string; paragraphs: string[] }): Buffer {
  const zip = new AdmZip();

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  zip.addFile('[Content_Types].xml', Buffer.from(contentTypes, 'utf-8'));

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  zip.addFile('_rels/.rels', Buffer.from(rels, 'utf-8'));

  const bodyXml = opts.paragraphs
    .map(
      (p) =>
        `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:color w:val="333333"/></w:rPr><w:t xml:space="preserve">${escapeXml(
          p
        )}</w:t></w:r></w:p>`
    )
    .join('');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:after="120"/></w:pPr>
      <w:r>
        <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:sz w:val="32"/><w:color w:val="583682"/></w:rPr>
        <w:t>${escapeXml(opts.title)}</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/></w:pPr>
      <w:r>
        <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:i/><w:sz w:val="20"/><w:color w:val="706a7c"/></w:rPr>
        <w:t>${escapeXml(opts.subtitle || 'Fakultas Ilmu Administrasi - Universitas Madura')}</w:t>
      </w:r>
    </w:p>
    <w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="583682"/></w:pBdr><w:spacing w:after="240"/></w:pPr><w:r><w:t></w:t></w:r></w:p>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;
  zip.addFile('word/document.xml', Buffer.from(documentXml, 'utf-8'));

  return zip.toBuffer();
}

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
