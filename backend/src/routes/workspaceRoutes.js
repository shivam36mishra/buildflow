import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { definitions, validId, validateRecord, validateReferences, validateAssignment, listRecords, serializeRecord } from '../services/workspaceRecords.js';
import Project from '../models/Project.js';

export function createRecordRouter(def) {
  const router = Router();
  router.use(protect);
  router.param('id', (req, res, next, id) => validId(id) ? next() : res.status(400).json({ message: 'Invalid record ID.' }));

  router.get('/', async (req, res, next) => {
    try { res.json(await listRecords(def, req.user._id)); } catch (error) { next(error); }
  });
  router.get('/:id', async (req, res, next) => {
    try {
      const row = await def.model.findOne({ _id: req.params.id, owner: req.user._id });
      if (!row) return res.status(404).json({ message: def.label + ' not found.' });
      res.json(serializeRecord(row, def));
    } catch (error) { next(error); }
  });
  router.post('/', async (req, res, next) => {
    try {
      const { data, error } = validateRecord(def, req.body);
      if (error) return res.status(400).json({ message: error });
      const referenceError = await validateReferences(def, data, req.user._id);
      if (referenceError) return res.status(400).json({ message: referenceError });
      const assignmentError = await validateAssignment(def, data, req.user._id);
      if (assignmentError) return res.status(400).json({ message: assignmentError });
      const row = await def.model.create({ ...data, owner: req.user._id });
      res.status(201).json(serializeRecord(row, def));
    } catch (error) { next(error); }
  });
  router.patch('/:id', async (req, res, next) => {
    try {
      const { data, error } = validateRecord(def, req.body, true);
      if (error) return res.status(400).json({ message: error });
      const referenceError = await validateReferences(def, data, req.user._id);
      if (referenceError) return res.status(400).json({ message: referenceError });
      const existing = await def.model.findOne({ _id: req.params.id, owner: req.user._id });
      if (!existing) return res.status(404).json({ message: def.label + ' not found.' });
      const assignmentError = await validateAssignment(def, data, req.user._id, existing);
      if (assignmentError) return res.status(400).json({ message: assignmentError });
      const row = await def.model.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { $set: data }, { new: true, runValidators: true });
      if (!row) return res.status(404).json({ message: def.label + ' not found.' });
      res.json(serializeRecord(row, def));
    } catch (error) { next(error); }
  });
  router.delete('/:id', async (req, res, next) => {
    try {
      const owner = req.user._id;
      if (def.beforeDelete) {
        const conflict = await def.beforeDelete(req.params.id, owner);
        if (conflict) return res.status(409).json({ message: conflict });
      }
      const row = await def.model.findOneAndDelete({ _id: req.params.id, owner });
      if (!row) return res.status(404).json({ message: def.label + ' not found.' });
      res.json({ message: def.label + ' deleted.' });
    } catch (error) { next(error); }
  });
  return router;
}

export const workersRouter = createRecordRouter(definitions.workers);
export const schedulesRouter = createRecordRouter(definitions.schedules);
export const expensesRouter = createRecordRouter(definitions.expenses);

// Report source: one owner-scoped snapshot, no persisted duplicate report records.
const sumAmounts = rows => Number(rows.reduce((total, row) => total + BigInt(Math.round(row.amount * 100)), 0n)) / 100;
export const reportsRouter = Router();
reportsRouter.use(protect);
reportsRouter.get('/', async (req, res, next) => {
  try {
    const owner = req.user._id;
    const [projects, workers, schedules, expenses] = await Promise.all([
      req.query.scope === "workspace" ? Promise.resolve([]) : Project.find({ owner }).sort({ createdAt: -1, _id: -1 }).lean(),
      listRecords(definitions.workers, owner),
      listRecords(definitions.schedules, owner),
      listRecords(definitions.expenses, owner),
    ]);
    if (req.query.scope === "workspace") return res.json({ projects: [], workers, schedules, expenses });
    res.json({
      projects: projects.map(({ _id, name, location, progress, budget, timeline, status }) => ({ id: String(_id), name, location, progress, budget, timeline, status })),
      workers, schedules, expenses,
      summary: {
        activeProjects: projects.filter(p => p.status !== 'Completed').length,
        activeWorkers: workers.filter(w => w.status === 'Active').length,
        delayedTasks: schedules.filter(s => s.status === 'Delayed').length,
        paidExpenses: sumAmounts(expenses.filter(e => e.status === 'Paid')),
        pendingInvoices: sumAmounts(expenses.filter(e => e.status === 'Pending')),
      },
    });
  } catch (error) { next(error); }
});
