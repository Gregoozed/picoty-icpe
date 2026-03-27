import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { TestAssignment, TestDefinition, TestQuestion, TestResponse, Site, UserSite, User } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { upload } from '../middleware/upload.js';
import { notificationService } from '../services/notification.js';
import { generateTestReport } from '../services/pdf-report.js';
import path from 'path';

export const testsRouter = Router();

testsRouter.use(authenticate);

// ─── Get pending tests for current user (with questions) ────────────
testsRouter.get('/my-tests', async (req, res, next) => {
  try {
    const { userId, role } = req.user!;

    let siteIds: string[] | undefined;
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({
        where: { userId },
        attributes: ['siteId'],
      });
      siteIds = userSites.map((us) => us.siteId);
    }

    const where: Record<string, unknown> = {
      status: { [Op.in]: ['pending', 'overdue'] },
      archivedAt: { [Op.is]: null },
    };
    if (siteIds) {
      where.siteId = { [Op.in]: siteIds };
    }

    const tests = await TestAssignment.findAll({
      where,
      include: [
        {
          model: TestDefinition,
          as: 'testDefinition',
          include: [
            { model: TestQuestion, as: 'questions', order: [['orderIndex', 'ASC']] },
          ],
        },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
      order: [['status', 'ASC'], ['dueDate', 'ASC']],
    });

    res.json({ tests });
  } catch (error) {
    next(error);
  }
});

// ─── Complete a test with question responses ────────────────────────

const responseSchema = z.object({
  questionId: z.string().uuid(),
  answer: z.string().min(1),
  note: z.string().optional(),
});

const completeTestSchema = z.object({
  controlDate: z.coerce.date(),
  responses: z.array(responseSchema).min(1),
  comment: z.string().optional(),
});

testsRouter.post('/:id/complete', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { controlDate, responses, comment } = completeTestSchema.parse(req.body);

    const assignment = await TestAssignment.findByPk(id, {
      include: [
        {
          model: TestDefinition,
          as: 'testDefinition',
          include: [{ model: TestQuestion, as: 'questions' }],
        },
        { model: Site, as: 'site' },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Test non trouve');
    }

    if (['completed_ok', 'completed_nok', 'pending_review'].includes(assignment.status)) {
      throw new AppError(400, 'Ce test a deja ete realise');
    }

    if (controlDate < assignment.periodStart || controlDate > assignment.periodEnd) {
      throw new AppError(400, 'La date de controle doit etre dans la periode du test');
    }

    // Validate all questions are answered
    const questions = (assignment.testDefinition as any)?.questions ?? [];
    const questionMap = new Map(questions.map((q: any) => [q.id, q]));

    for (const r of responses) {
      if (!questionMap.has(r.questionId)) {
        throw new AppError(400, `Question ${r.questionId} invalide pour ce test`);
      }
    }

    if (responses.length < questions.length) {
      throw new AppError(400, 'Toutes les questions doivent avoir une reponse');
    }

    // Create responses and compute conformity
    const testResponses = [];
    let allConform = true;

    for (const r of responses) {
      // Determine conformity: "Conforme" = conform, anything else = non-conform
      const answerNorm = r.answer.trim().toLowerCase();
      const isConform = answerNorm === 'conforme' || answerNorm === 'oui';
      if (!isConform) allConform = false;

      testResponses.push({
        testAssignmentId: id,
        testQuestionId: r.questionId,
        answer: r.answer,
        isConform,
        note: !isConform ? (r.note ?? null) : null,
      });
    }

    await TestResponse.bulkCreate(testResponses);

    await assignment.update({
      status: allConform ? 'completed_ok' : 'completed_nok',
      completedAt: new Date(),
      completedBy: req.user!.userId,
      controlDate,
      isConform: allConform,
      comment: comment ?? null,
      reviewedAt: new Date(),
    });

    // Notify admins of completion
    const operator = await User.findByPk(req.user!.userId);
    notificationService.notifyTestCompleted(id, operator?.name ?? 'Inconnu', allConform).catch(() => {});

    // Alert admins if test is non-conforme
    if (!allConform) {
      const site = await Site.findByPk(assignment.siteId, { attributes: ['name'] });
      notificationService.notifyTestNonConform(id, operator?.name ?? 'Inconnu', site?.name ?? '').catch(() => {});
    }

    // Generate PDF report immediately (no admin review step)
    generateTestReport(id as string).catch(() => {});

    // Reload with responses
    const updated = await TestAssignment.findByPk(id, {
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: TestResponse, as: 'responses', include: [{ model: TestQuestion, as: 'question' }] },
      ],
    });

    res.json({ test: updated });
  } catch (error) {
    next(error);
  }
});

// ─── Upload attachment for a non-conform response ───────────────────
testsRouter.post('/responses/:responseId/attachment', upload.single('file'), async (req, res, next) => {
  try {
    const responseId = req.params.responseId as string;
    const file = req.file;
    if (!file) {
      throw new AppError(400, 'Aucun fichier fourni');
    }

    const response = await TestResponse.findByPk(responseId);
    if (!response) {
      throw new AppError(404, 'Reponse non trouvee');
    }

    // Store relative path from uploads/
    const relativePath = path.relative(path.resolve('uploads'), file.path);
    await response.update({ attachmentUrl: `/uploads/${relativePath}` });

    res.json({ attachmentUrl: response.attachmentUrl });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: pending review count (lightweight) ──────────────────────
testsRouter.get('/pending-review-count', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const count = await TestAssignment.count({ where: { status: 'pending_review' } });
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: tests pending review ─────────────────────────────────────
testsRouter.get('/pending-review', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const tests = await TestAssignment.findAll({
      where: { status: 'pending_review' },
      include: [
        { model: TestDefinition, as: 'testDefinition', attributes: ['name', 'frequency', 'procedure'] },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: User, as: 'completedByUser', attributes: ['id', 'name'] },
      ],
      order: [['completedAt', 'DESC']],
    });
    res.json({ tests });
  } catch (error) {
    next(error);
  }
});

// ─── Get full test detail (read-only for all, review for admins) ─────
testsRouter.get('/:id/detail', async (req, res, next) => {
  try {
    const test = await TestAssignment.findByPk(req.params.id as string, {
      include: [
        {
          model: TestDefinition,
          as: 'testDefinition',
          attributes: ['name', 'frequency', 'procedure'],
          include: [{ model: TestQuestion, as: 'questions' }],
        },
        { model: Site, as: 'site' },
        { model: User, as: 'completedByUser', attributes: ['id', 'name'] },
        {
          model: TestResponse,
          as: 'responses',
          include: [{ model: TestQuestion, as: 'question' }],
        },
      ],
    });
    if (!test) throw new AppError(404, 'Test non trouve');
    res.json({ test });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: review/validate a test ──────────────────────────────────
const reviewSchema = z.object({
  decision: z.enum(['completed_ok', 'completed_nok']),
  responseReviews: z.array(z.object({
    responseId: z.string().uuid(),
    adminNote: z.string().optional(),
    isUnsatisfactory: z.boolean().optional(),
  })).optional(),
});

testsRouter.post('/:id/review', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { decision, responseReviews } = reviewSchema.parse(req.body);

    const assignment = await TestAssignment.findByPk(id as string);
    if (!assignment) throw new AppError(404, 'Test non trouve');
    if (assignment.status !== 'pending_review') {
      throw new AppError(400, 'Ce test n\'est pas en attente de validation');
    }

    // Update individual response reviews
    if (responseReviews && responseReviews.length > 0) {
      for (const rr of responseReviews) {
        await TestResponse.update(
          {
            adminNote: rr.adminNote ?? null,
            isUnsatisfactory: rr.isUnsatisfactory ?? false,
          },
          { where: { id: rr.responseId, testAssignmentId: id } },
        );
      }
    }

    // Update assignment with final decision
    await assignment.update({
      status: decision,
      isConform: decision === 'completed_ok',
      reviewedBy: req.user!.userId,
      reviewedAt: new Date(),
    });

    // Now generate PDF report with final status
    generateTestReport(id as string).catch(() => {});

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: request test replay ──────────────────────────────────────
const replaySchema = z.object({
  reason: z.string().min(1, 'La raison est requise'),
});

testsRouter.post('/:id/request-replay', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const { reason } = replaySchema.parse(req.body);

    const assignment = await TestAssignment.findByPk(id, {
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
    });
    if (!assignment) throw new AppError(404, 'Test non trouve');

    if (!['completed_ok', 'completed_nok'].includes(assignment.status)) {
      throw new AppError(400, 'Seuls les tests termines peuvent etre rejoues');
    }

    // Archive the old test
    await assignment.update({
      archivedAt: new Date(),
      archivedReason: reason,
    });

    // Create a new pending test assignment
    const newAssignment = await TestAssignment.create({
      siteId: assignment.siteId,
      testDefinitionId: assignment.testDefinitionId,
      periodStart: assignment.periodStart,
      periodEnd: assignment.periodEnd,
      dueDate: assignment.periodEnd,
      status: 'pending',
      replayOfId: assignment.id,
    });

    // Notify site users
    const site = assignment.get('site') as Site;
    const testDef = assignment.get('testDefinition') as TestDefinition;
    notificationService.notifyTestReplayRequested(
      newAssignment.id, reason, site.name, testDef.name,
    ).catch(() => {});

    res.json({ ok: true, newTestId: newAssignment.id });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: send manual reminder for an overdue test ─────────────────
testsRouter.post('/:id/send-reminder', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const assignment = await TestAssignment.findByPk(id);
    if (!assignment) throw new AppError(404, 'Test non trouve');

    if (assignment.status !== 'overdue') {
      throw new AppError(400, 'Seuls les tests en retard peuvent recevoir un rappel');
    }

    const admin = await User.findByPk(req.user!.userId);
    const adminName = admin?.name ?? 'Admin';
    const count = await notificationService.sendManualReminder(id, adminName);

    res.json({ ok: true, notifiedCount: count });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: list test definitions with questions ────────────────────
testsRouter.get('/definitions', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const definitions = await TestDefinition.findAll({
      where: { isActive: true },
      include: [{ model: TestQuestion, as: 'questions', order: [['orderIndex', 'ASC']] }],
      order: [['name', 'ASC']],
    });
    res.json({ definitions });
  } catch (error) {
    next(error);
  }
});

// ─── Admin: set questions for a test definition ─────────────────────
const setQuestionsSchema = z.object({
  questions: z.array(z.object({
    label: z.string().min(1),
    expectedAnswer: z.string().min(1),
  })).min(2).max(5),
});

testsRouter.put('/definitions/:id/questions', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const { questions } = setQuestionsSchema.parse(req.body);

    const definition = await TestDefinition.findByPk(id);
    if (!definition) {
      throw new AppError(404, 'Definition de test non trouvee');
    }

    // Replace all questions
    await TestQuestion.destroy({ where: { testDefinitionId: id } });
    await TestQuestion.bulkCreate(
      questions.map((q, i) => ({
        testDefinitionId: id,
        label: q.label,
        expectedAnswer: q.expectedAnswer,
        orderIndex: i,
      })),
    );

    const updated = await TestDefinition.findByPk(id, {
      include: [{ model: TestQuestion, as: 'questions' }],
    });

    res.json({ definition: updated });
  } catch (error) {
    next(error);
  }
});

// ─── Pending / upcoming tests endpoint ─────────────────────────────
testsRouter.get('/pending', async (req, res, next) => {
  try {
    const { userId, role } = req.user!;
    const { siteId, frequency, entityId, dateFrom, dateTo } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);

    const where: Record<string, unknown> = {
      status: { [Op.in]: ['pending', 'overdue'] },
      archivedAt: { [Op.is]: null },
    };

    // Role-based filtering
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      const userSiteIds = userSites.map((us) => us.siteId);
      where.siteId = siteId ? (userSiteIds.includes(siteId as string) ? siteId : { [Op.in]: [] }) : { [Op.in]: userSiteIds };
    } else if (siteId) {
      where.siteId = siteId;
    }

    if (dateFrom || dateTo) {
      const dateFilter: Record<string, Date> = {};
      if (dateFrom) dateFilter[Op.gte as unknown as string] = new Date(dateFrom as string);
      if (dateTo) dateFilter[Op.lte as unknown as string] = new Date(dateTo as string);
      where.dueDate = dateFilter;
    }

    const testDefWhere: Record<string, unknown> = {};
    if (frequency) testDefWhere.frequency = frequency;

    const siteWhere: Record<string, unknown> = {};
    if (entityId) siteWhere.entityId = entityId;

    const { rows: tests, count: total } = await TestAssignment.findAndCountAll({
      where,
      include: [
        { model: TestDefinition, as: 'testDefinition', attributes: ['name', 'frequency'], where: Object.keys(testDefWhere).length > 0 ? testDefWhere : undefined },
        { model: Site, as: 'site', attributes: ['id', 'name', 'region'], where: Object.keys(siteWhere).length > 0 ? siteWhere : undefined },
      ],
      order: [['dueDate', 'ASC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      tests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

// ─── History endpoint ────────────────────────────────────────────────
testsRouter.get('/history', async (req, res, next) => {
  try {
    const { userId, role } = req.user!;
    const { siteId, status, frequency, dateFrom, dateTo, testDefinitionId } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);

    const where: Record<string, unknown> = {
      archivedAt: { [Op.is]: null }, // Exclude archived tests
    };

    // Only show completed tests — exclude pending, overdue
    if (status) {
      where.status = status;
    } else {
      where.status = { [Op.in]: ['completed_ok', 'completed_nok'] };
    }

    // Role-based filtering
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      const userSiteIds = userSites.map((us) => us.siteId);
      where.siteId = siteId ? (userSiteIds.includes(siteId as string) ? siteId : { [Op.in]: [] }) : { [Op.in]: userSiteIds };
    } else if (siteId) {
      where.siteId = siteId;
    }
    if (testDefinitionId) where.testDefinitionId = testDefinitionId;

    if (dateFrom || dateTo) {
      const dateFilter: Record<string, Date> = {};
      if (dateFrom) dateFilter[Op.gte as unknown as string] = new Date(dateFrom as string);
      if (dateTo) dateFilter[Op.lte as unknown as string] = new Date(dateTo as string);
      where.controlDate = dateFilter;
    }

    const testDefWhere: Record<string, unknown> = {};
    if (frequency) testDefWhere.frequency = frequency;

    const { rows: tests, count: total } = await TestAssignment.findAndCountAll({
      where,
      include: [
        { model: TestDefinition, as: 'testDefinition', attributes: ['name', 'frequency'], where: Object.keys(testDefWhere).length > 0 ? testDefWhere : undefined },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
      order: [['completedAt', 'DESC'], ['dueDate', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      tests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

// ─── Calendar endpoint ──────────────────────────────────────────────
testsRouter.get('/calendar', async (req, res, next) => {
  try {
    const { userId, role } = req.user!;
    const month = (req.query.month as string) || new Date().toISOString().slice(0, 7);
    const siteId = req.query.siteId as string | undefined;

    // Parse month bounds
    const [year, mon] = month.split('-').map(Number);
    const monthStart = new Date(year!, mon! - 1, 1);
    const monthEnd = new Date(year!, mon!, 0, 23, 59, 59, 999);

    // Build where clause
    const where: Record<string, unknown> = {
      dueDate: { [Op.between]: [monthStart, monthEnd] },
    };

    if (siteId) {
      where.siteId = siteId;
    } else if (role === 'station_manager') {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      where.siteId = { [Op.in]: userSites.map((us) => us.siteId) };
    }

    const assignments = await TestAssignment.findAll({
      where,
      include: [
        { model: TestDefinition, as: 'testDefinition', attributes: ['name', 'frequency'] },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
      order: [['dueDate', 'ASC']],
    });

    // Group by day
    const days: Record<string, Array<{ id: string; testName: string; siteName: string; status: string; dueDate: string; frequency: string }>> = {};

    for (const a of assignments) {
      const day = new Date(a.dueDate).toISOString().split('T')[0]!;
      if (!days[day]) days[day] = [];
      days[day].push({
        id: a.id,
        testName: (a as any).testDefinition?.name ?? '',
        siteName: (a as any).site?.name ?? '',
        status: a.status,
        dueDate: a.dueDate.toISOString(),
        frequency: (a as any).testDefinition?.frequency ?? '',
      });
    }

    res.json({ month, days });
  } catch (error) {
    next(error);
  }
});

// ─── Test history for a site ────────────────────────────────────────
testsRouter.get('/site/:siteId', async (req, res, next) => {
  try {
    const { siteId } = req.params;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);

    const { rows: tests, count: total } = await TestAssignment.findAndCountAll({
      where: { siteId },
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: TestResponse, as: 'responses', include: [{ model: TestQuestion, as: 'question' }] },
      ],
      order: [['dueDate', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      tests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});
