import { Router } from 'express';
import { sequelize } from '../db/index.js';
import { DocumentFolder, DocumentSlot, Document, Site, UserSite } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { requireSiteAccess } from '../middleware/require-site-access.js';
import { AppError } from '../middleware/error-handler.js';
import { upload } from '../middleware/upload.js';
import { ICPE_STRUCTURE } from '../data/icpe-structure.js';
import type { FolderTemplate } from '../data/icpe-structure.js';
import type { Transaction } from 'sequelize';
import { Op } from 'sequelize';
import { auditService } from '../services/audit.js';
import path from 'path';
import fs from 'fs';

/** Sanitize a filename: strip dangerous chars, limit length */
function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\.{2,}/g, '.')
    .trim()
    .substring(0, 255) || 'document';
}

export const documentsRouter = Router();

documentsRouter.use(authenticate);

// ─── Ensure ICPE structure exists for a site ──────────────────────────

const OLD_SLUGS = ['arretes', 'plans', 'etude-dangers', 'registres', 'rapports-controle', 'exploitation', 'formations', 'correspondances'];

async function ensureIcpeStructure(siteId: string): Promise<void> {
  const existing = await DocumentFolder.count({ where: { siteId, isSystem: true } });
  if (existing > OLD_SLUGS.length) return; // Already has new structure

  const tx = await sequelize.transaction();
  try {
    // Clean up old flat folders (only if they have no documents)
    if (existing > 0 && existing <= OLD_SLUGS.length) {
      const oldFolders = await DocumentFolder.findAll({
        where: { siteId, isSystem: true },
        include: [{ model: Document, as: 'documents', attributes: ['id'] }],
        transaction: tx,
      });
      const emptyOld = oldFolders.filter((f) => (f.documents?.length ?? 0) === 0 && OLD_SLUGS.includes(f.slug));
      for (const f of emptyOld) {
        await f.destroy({ transaction: tx });
      }
    }

    // Create the full ICPE tree
    await createTree(siteId, ICPE_STRUCTURE, null, tx);
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

async function createTree(siteId: string, templates: FolderTemplate[], parentId: string | null, tx: Transaction): Promise<void> {
  for (let i = 0; i < templates.length; i++) {
    const t = templates[i]!;
    const folder = await DocumentFolder.create(
      { siteId, parentId, name: t.name, slug: t.slug, orderIndex: i, isSystem: true },
      { transaction: tx },
    );

    if (t.slots && t.slots.length > 0) {
      await DocumentSlot.bulkCreate(
        t.slots.map((s, j) => ({
          folderId: folder.id,
          name: s.name,
          slotType: s.type,
          orderIndex: j,
          isSystem: true,
        })),
        { transaction: tx },
      );
    }

    if (t.children && t.children.length > 0) {
      await createTree(siteId, t.children, folder.id, tx);
    }
  }
}

// ─── Helper: check user can access a folder's site ──────────────────
async function checkFolderAccess(folderId: string, user: { userId: string; role: string }): Promise<DocumentFolder> {
  const folder = await DocumentFolder.findByPk(folderId);
  if (!folder) throw new AppError(404, 'Dossier non trouvé');

  if (user.role !== 'icpe_admin' && user.role !== 'super_admin') {
    const access = await UserSite.findOne({
      where: { userId: user.userId, siteId: folder.siteId },
    });
    if (!access) throw new AppError(403, 'Accès refusé à ce site');
  }
  return folder;
}

async function checkDocumentAccess(docId: string, user: { userId: string; role: string }): Promise<Document> {
  const doc = await Document.findByPk(docId);
  if (!doc) throw new AppError(404, 'Document non trouvé');

  if (user.role !== 'icpe_admin' && user.role !== 'super_admin') {
    const access = await UserSite.findOne({
      where: { userId: user.userId, siteId: doc.siteId },
    });
    if (!access) throw new AppError(403, 'Accès refusé à ce site');
  }
  return doc;
}

// ─── GET /expiring — VP documents expiring within N days ─────────────

documentsRouter.get('/expiring', async (req, res, next) => {
  try {
    const siteIdsParam = req.query.siteIds as string | undefined;
    const days = parseInt(req.query.days as string, 10) || 60;

    let siteIds: string[] | undefined;
    if (siteIdsParam) {
      siteIds = siteIdsParam.split(',').filter(Boolean);
    }

    // Station managers can only see their own sites
    const { role, userId } = req.user!;
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      const allowedIds = userSites.map((us) => us.siteId);
      siteIds = siteIds ? siteIds.filter((id) => allowedIds.includes(id)) : allowedIds;
    }

    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    const where: Record<string, unknown> = {
      expiresAt: { [Op.between]: [now, futureDate] },
    };
    if (siteIds) {
      where.siteId = { [Op.in]: siteIds };
    }

    const documents = await Document.findAll({
      where,
      include: [
        { model: DocumentSlot, as: 'slot', where: { slotType: 'vp' }, attributes: ['id', 'name'] },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: DocumentFolder, as: 'folder', attributes: ['id', 'name'] },
      ],
      order: [['expiresAt', 'ASC']],
    });

    res.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        name: doc.name,
        siteName: (doc.get('site') as Site)?.name ?? '',
        siteId: doc.siteId,
        folderName: (doc.get('folder') as DocumentFolder)?.name ?? '',
        slotName: (doc.get('slot') as DocumentSlot)?.name ?? '',
        expiresAt: doc.expiresAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /tree/:siteId — full folder tree with slot counts ────────────

documentsRouter.get('/tree/:siteId', requireSiteAccess(), async (req, res, next) => {
  try {
    const siteId = req.params.siteId as string;
    await ensureIcpeStructure(siteId);

    const [site, folders] = await Promise.all([
      Site.findByPk(siteId, {
        attributes: ['id', 'energyTypes', 'applicableRubriques'],
      }),
      DocumentFolder.findAll({
        where: { siteId },
        include: [
          {
            model: DocumentSlot,
            as: 'slots',
            attributes: ['id'],
            include: [{ model: Document, as: 'documents', attributes: ['id'] }],
          },
        ],
        order: [['orderIndex', 'ASC'], ['name', 'ASC']],
      }),
    ]);

    // Build tree with slot counts
    const folderMap = new Map<string, any>();
    for (const f of folders) {
      const raw = f.toJSON() as any;
      const slotsTotal = raw.slots?.length ?? 0;
      const slotsFilled = raw.slots?.filter((s: any) => s.documents && s.documents.length > 0).length ?? 0;
      folderMap.set(f.id, {
        id: raw.id,
        name: raw.name,
        slug: raw.slug,
        parentId: raw.parentId,
        orderIndex: raw.orderIndex,
        slotsTotal,
        slotsFilled,
        children: [],
      });
    }

    const tree: any[] = [];
    for (const f of folderMap.values()) {
      if (f.parentId && folderMap.has(f.parentId)) {
        folderMap.get(f.parentId)!.children.push(f);
      } else {
        tree.push(f);
      }
    }

    // Propagate slot counts up the tree
    function sumSlots(node: any): { total: number; filled: number } {
      let total = node.slotsTotal;
      let filled = node.slotsFilled;
      for (const child of node.children) {
        const childSum = sumSlots(child);
        total += childSum.total;
        filled += childSum.filled;
      }
      node.slotsTotal = total;
      node.slotsFilled = filled;
      return { total, filled };
    }
    for (const root of tree) {
      sumSlots(root);
    }

    res.json({
      folders: tree,
      site: site ? { energyTypes: site.energyTypes, applicableRubriques: site.applicableRubriques } : null,
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /folder/:folderId/slots — slots with their documents ────────

documentsRouter.get('/folder/:folderId/slots', async (req, res, next) => {
  try {
    const folderId = req.params.folderId as string;
    const folder = await checkFolderAccess(folderId, req.user!);

    const slots = await DocumentSlot.findAll({
      where: { folderId },
      include: [{
        model: Document,
        as: 'documents',
        attributes: ['id', 'name', 'filename', 'mimeType', 'fileSize', 'expiresAt', 'createdAt'],
      }],
      order: [['orderIndex', 'ASC']],
    });

    res.json({ folder, slots });
  } catch (error) {
    next(error);
  }
});

// ─── POST /slots/:slotId/upload — upload file to a specific slot ─────

documentsRouter.post('/slots/:slotId/upload', upload.single('file'), async (req, res, next) => {
  try {
    const slotId = req.params.slotId as string;
    const file = req.file;
    if (!file) throw new AppError(400, 'Aucun fichier fourni');

    const slot = await DocumentSlot.findByPk(slotId, {
      include: [{ model: DocumentFolder, as: 'folder', attributes: ['id', 'siteId'] }],
    });
    if (!slot) throw new AppError(404, 'Emplacement non trouvé');

    const folder = await checkFolderAccess((slot as any).folder.id, req.user!);
    const relativePath = path.relative(path.resolve('uploads'), file.path);

    // Accept expiresAt for VP slots
    const expiresAt = slot.slotType === 'vp' && req.body.expiresAt
      ? new Date(req.body.expiresAt)
      : null;

    const doc = await Document.create({
      folderId: folder.id as string,
      slotId,
      siteId: folder.siteId,
      name: sanitizeFilename(req.body.name || file.originalname),
      filename: sanitizeFilename(file.originalname),
      mimeType: file.mimetype,
      fileSize: file.size,
      storagePath: relativePath,
      uploadedBy: req.user!.userId,
      testAssignmentId: null,
      expiresAt,
    });

    auditService.log({
      userId: req.user!.userId,
      action: 'document_uploaded',
      entityType: 'Document',
      entityId: doc.id,
      details: { name: doc.name, siteId: folder.siteId, slotId },
      ipAddress: req.ip,
    });

    res.status(201).json({ document: doc });
  } catch (error) {
    next(error);
  }
});

// ─── GET /folder/:folderId — legacy: documents in a folder ───────────

documentsRouter.get('/folder/:folderId', async (req, res, next) => {
  try {
    const folderId = req.params.folderId as string;
    const folder = await checkFolderAccess(folderId, req.user!);

    const documents = await Document.findAll({
      where: { folderId },
      order: [['createdAt', 'DESC']],
    });

    res.json({ folder, documents });
  } catch (error) {
    next(error);
  }
});

// ─── POST /folder/:folderId/upload — upload without slot ─────────────

documentsRouter.post('/folder/:folderId/upload', upload.single('file'), async (req, res, next) => {
  try {
    const folderId = req.params.folderId as string;
    const file = req.file;
    if (!file) throw new AppError(400, 'Aucun fichier fourni');

    const folder = await checkFolderAccess(folderId, req.user!);

    const relativePath = path.relative(path.resolve('uploads'), file.path);

    const doc = await Document.create({
      folderId,
      slotId: null,
      siteId: folder.siteId,
      name: sanitizeFilename(req.body.name || file.originalname),
      filename: sanitizeFilename(file.originalname),
      mimeType: file.mimetype,
      fileSize: file.size,
      storagePath: relativePath,
      uploadedBy: req.user!.userId,
      testAssignmentId: req.body.testAssignmentId || null,
    });

    auditService.log({
      userId: req.user!.userId,
      action: 'document_uploaded',
      entityType: 'Document',
      entityId: doc.id,
      details: { name: doc.name, siteId: folder.siteId },
      ipAddress: req.ip,
    });

    res.status(201).json({ document: doc });
  } catch (error) {
    next(error);
  }
});

// ─── GET /:id/download ───────────────────────────────────────────────

documentsRouter.get('/:id/download', async (req, res, next) => {
  try {
    const doc = await checkDocumentAccess(req.params.id as string, req.user!);

    const filePath = path.resolve('uploads', doc.storagePath);
    if (!fs.existsSync(filePath)) throw new AppError(404, 'Fichier introuvable');

    res.download(filePath, doc.filename);
  } catch (error) {
    next(error);
  }
});

// ─── DELETE /:id (admin only) ────────────────────────────────────────

documentsRouter.delete('/:id', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const doc = await checkDocumentAccess(req.params.id as string, req.user!);

    const filePath = path.resolve('uploads', doc.storagePath);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await doc.destroy();

    auditService.log({
      userId: req.user!.userId,
      action: 'document_deleted',
      entityType: 'Document',
      entityId: req.params.id as string,
      details: { name: doc.name, siteId: doc.siteId },
      ipAddress: req.ip,
    });

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
