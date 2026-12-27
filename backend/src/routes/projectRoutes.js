import { Router } from 'express';
import Project from '../models/Project.js';
import Worker from '../models/Worker.js';
import Schedule from '../models/Schedule.js';
import Expense from '../models/Expense.js';
import { canonicalBudget } from '../services/budget.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const fields = ['name', 'location', 'progress', 'budget', 'timeline', 'status'];
const validStatuses = ['On Track', 'At Risk', 'Completed'];

// Accept only project fields, never owner, _id or MongoDB operators.
function validateProject(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'A project object is required.' };
  }

  const data = {};
  for (const field of fields) {
    if (!Object.hasOwn(body, field)) {
      if (!partial && ['name', 'location', 'budget', 'timeline'].includes(field)) {
        return { error: field + ' is required.' };
      }
      continue;
    }

    const value = body[field];
    if (field === 'progress') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
        return { error: 'Progress must be between 0 and 100.' };
      }
      data[field] = value;
    } else if (field === 'budget') {
      const budget = canonicalBudget(value);
      if (budget === null) return { error: 'Enter a positive budget up to ₹1,00,000 Cr with at most two rupee decimal places.' };
      data[field] = budget;
    } else if (field === 'status') {
      if (!validStatuses.includes(value)) return { error: 'Invalid project status.' };
      data[field] = value;
    } else {
      if (typeof value !== 'string' || !value.trim() || value.trim().length > 200) {
        return { error: field + ' must contain 1–200 characters.' };
      }
      data[field] = value.trim();
    }
  }

  if (partial && Object.keys(data).length === 0) return { error: 'No project fields to update.' };
  return { data };
}

router.param('id', (req, res, next, id) => {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return res.status(400).json({ message: 'Invalid project ID.' });
  }
  next();
});

router.get('/', async (req, res, next) => {
  try {
    res.json(await Project.find({ owner: req.user._id }).sort({ createdAt: -1, _id: -1 }).lean());
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    res.json(project);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { data, error } = validateProject(req.body);
    if (error) return res.status(400).json({ message: error });
    const project = await Project.create({ ...data, owner: req.user._id });
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const { data, error } = validateProject(req.body, true);
    if (error) return res.status(400).json({ message: error });
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    res.json(project);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const filter = { owner: req.user._id, projectId: req.params.id };
    if (await Worker.exists(filter) || await Schedule.exists(filter)) {
      return res.status(409).json({ message: 'Delete or reassign the linked workers and schedules before deleting this project.' });
    }
    if (await Expense.exists(filter)) return res.status(409).json({ message: 'Reassign or delete the linked expenses in Budget before deleting this project.' });
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    res.json({ message: 'Project deleted.' });
  } catch (error) {
    next(error);
  }
});

export default router;
