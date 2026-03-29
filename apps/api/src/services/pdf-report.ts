import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { TestAssignment, TestDefinition, TestQuestion, TestResponse, Site, User, DocumentFolder, Document } from '../db/models/index.js';
import { logger } from '../lib/logger.js';

const UPLOAD_DIR = path.resolve('uploads');

export async function generateTestReport(assignmentId: string): Promise<string | null> {
  try {
    const assignment = await TestAssignment.findByPk(assignmentId, {
      include: [
        {
          model: TestDefinition,
          as: 'testDefinition',
          include: [{ model: TestQuestion, as: 'questions' }],
        },
        { model: Site, as: 'site' },
        {
          model: TestResponse,
          as: 'responses',
          include: [{ model: TestQuestion, as: 'question' }],
        },
      ],
    });

    if (!assignment) return null;

    const site = assignment.get('site') as Site;
    const testDef = assignment.get('testDefinition') as TestDefinition;
    const responses = (assignment.get('responses') as TestResponse[]) ?? [];
    const operator = assignment.completedBy ? await User.findByPk(assignment.completedBy) : null;

    // Prepare output path
    const now = new Date();
    const subDir = path.join(UPLOAD_DIR, site.id, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    fs.mkdirSync(subDir, { recursive: true });

    const safeName = testDef.name.replace(/[^a-zA-Z0-9_\u00C0-\u024F -]/g, '').replace(/\s+/g, '-');
    const dateStr = now.toISOString().split('T')[0];
    const filename = `${safeName}-${dateStr}.pdf`;
    const filePath = path.join(subDir, filename);

    // Create PDF
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // ─── Header ──────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 70).fill('#C8102E');
    doc.fontSize(22).fillColor('#FFFFFF').text('ICPE Picoty', 50, 20);
    doc.fontSize(11).text('Rapport de contrôle réglementaire', 50, 46);

    doc.moveDown(3);
    doc.fillColor('#1A1A1A');

    // ─── Site info ───────────────────────────────────────────────
    doc.fontSize(14).text('Informations du site', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10);
    doc.text(`Site : ${site.name}`);
    if (site.address) doc.text(`Adresse : ${site.address}`);
    if (site.region) doc.text(`Région : ${site.region}`);
    doc.text(`Mode d'exploitation : ${site.operatingMode === '24h' ? '24h/24' : 'Standard'}`);

    doc.moveDown(1);

    // ─── Test info ───────────────────────────────────────────────
    doc.fontSize(14).text('Informations du test', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10);
    doc.text(`Test : ${testDef.name}`);
    doc.text(`Fréquence : ${testDef.frequency}`);
    doc.text(`Période : ${new Date(assignment.periodStart).toLocaleDateString('fr-FR')} au ${new Date(assignment.periodEnd).toLocaleDateString('fr-FR')}`);
    doc.text(`Date de contrôle : ${assignment.controlDate ? new Date(assignment.controlDate).toLocaleDateString('fr-FR') : '-'}`);
    doc.text(`Opérateur : ${operator?.name ?? 'Inconnu'}`);
    doc.text(`Date de réalisation : ${assignment.completedAt ? new Date(assignment.completedAt).toLocaleDateString('fr-FR') : '-'}`);

    doc.moveDown(1);

    // ─── Conformity status ───────────────────────────────────────
    const statusColor = assignment.isConform ? '#22C55E' : '#EF4444';
    const statusLabel = assignment.isConform ? 'CONFORME' : 'NON CONFORME';

    doc.fontSize(14).text('Résultat', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(16).fillColor(statusColor).text(statusLabel, { align: 'center' });
    doc.fillColor('#1A1A1A');

    doc.moveDown(1);

    // ─── Questions and responses ─────────────────────────────────
    doc.fontSize(14).text('Questions et réponses', { underline: true });
    doc.moveDown(0.5);

    const sortedResponses = [...responses].sort((a, b) => {
      const qa = (a as any).question?.orderIndex ?? 0;
      const qb = (b as any).question?.orderIndex ?? 0;
      return qa - qb;
    });

    for (let i = 0; i < sortedResponses.length; i++) {
      const r = sortedResponses[i]!;
      const q = (r as any).question;
      const respColor = r.isConform ? '#22C55E' : '#EF4444';
      const respIcon = r.isConform ? '✓' : '✗';

      doc.fontSize(10).fillColor('#1A1A1A');
      doc.text(`${i + 1}. ${q?.label ?? 'Question'}`, { continued: false });
      doc.fillColor(respColor).text(`   ${respIcon} ${r.answer}`, { continued: false });
      doc.fillColor('#1A1A1A');

      if (r.note) {
        doc.fontSize(9).fillColor('#666666').text(`   Note : ${r.note}`);
        doc.fillColor('#1A1A1A');
      }

      doc.moveDown(0.3);
    }

    // ─── General comment ─────────────────────────────────────────
    if (assignment.comment) {
      doc.moveDown(0.5);
      doc.fontSize(14).text('Commentaire général', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).text(assignment.comment);
    }

    doc.moveDown(2);

    // ─── Signature placeholder ───────────────────────────────────
    doc.fontSize(10).text('Signature de l\'opérateur :', { underline: false });
    doc.moveDown(0.5);
    doc.rect(doc.x, doc.y, 200, 60).stroke('#CCCCCC');

    // ─── Footer ──────────────────────────────────────────────────
    const footerY = doc.page.height - 40;
    doc.fontSize(8).fillColor('#999999');
    doc.text(
      `Rapport genere automatiquement le ${new Date().toLocaleDateString('fr-FR')} — Plateforme ICPE Picoty`,
      50, footerY,
      { align: 'center', width: doc.page.width - 100 },
    );

    doc.end();

    // Wait for stream to finish
    await new Promise<void>((resolve, reject) => {
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    // Save relative path
    const relativePath = path.relative(UPLOAD_DIR, filePath);

    // Update assignment with document URL
    await assignment.update({ documentUrl: `/uploads/${relativePath}` });

    // Auto-file in the ICPE "Rapports de controle" folder
    const reportsFolder = await DocumentFolder.findOne({
      where: { siteId: site.id, slug: 'rapports-controle' },
    });

    if (reportsFolder) {
      await Document.create({
        folderId: reportsFolder.id,
        siteId: site.id,
        name: `${testDef.name} - ${dateStr}`,
        filename,
        mimeType: 'application/pdf',
        fileSize: fs.statSync(filePath).size,
        storagePath: relativePath,
        uploadedBy: assignment.completedBy,
        testAssignmentId: assignmentId,
      });
    }

    logger.info(`PDF report generated: ${relativePath}`);
    return relativePath;
  } catch (error) {
    logger.error('Failed to generate PDF report', { error, assignmentId });
    return null;
  }
}
