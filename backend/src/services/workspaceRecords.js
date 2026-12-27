import Worker from '../models/Worker.js';
import Schedule from '../models/Schedule.js';
import Expense from '../models/Expense.js';
import Project from '../models/Project.js';

export const validId = value => typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);
const isText = (value, max = 200) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
export const validDate = value => {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(time.getTime()) && time.toISOString().slice(0, 10) === value;
};
const between = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const oneOf = values => value => values.includes(value);
export const definitions = {
  workers: {
    model: Worker,
    label: 'Worker',
    fields: {
      name: isText, role: value => isText(value, 100), phone: value => isText(value, 60),
      projectId: validId, location: isText, status: oneOf(['Active', 'On Leave', 'Inactive']),
      attendance: value => between(value, 0, 100),
    },
    refs: { projectId: Project },
    beforeDelete: async (id, owner) => {
      if (await Schedule.exists({ owner, workerId: id })) return 'Delete or reassign this worker’s schedule tasks before deleting the worker.';
    },
  },
  schedules: {
    model: Schedule,
    label: 'Schedule',
    fields: {
      projectId: validId, workerId: validId, task: isText, date: validDate,
      time: value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      status: oneOf(['Completed', 'In Progress', 'Delayed']),
    },
    refs: { projectId: Project, workerId: Worker },
  },
  expenses: {
    model: Expense,
    label: 'Expense',
    fields: {
      projectId: validId, date: validDate, description: isText, category: oneOf(['Materials', 'Labour', 'Equipment', 'Transportation', 'Other']),
      amount: value => between(value, 0.01, 1e12) && Math.abs(value * 100 - Math.round(value * 100)) < 0.02,
      status: oneOf(['Paid', 'Pending']),
    },
    refs: { projectId: Project },
  },
};

export function validateRecord(def, body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'A record object is required.' };
  const data = {};
  for (const [key, validate] of Object.entries(def.fields)) {
    if (!Object.hasOwn(body, key)) {
      if (!partial) return { error: key + ' is required.' };
      continue;
    }
    if (!validate(body[key])) return { error: 'Invalid ' + key + '.' };
    data[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    if (key === 'amount') data[key] = Math.round(data[key] * 100) / 100;
  }
  if (partial && Object.keys(data).length === 0) return { error: 'No supported fields to update.' };
  return { data };
}

export async function validateReferences(def, data, owner) {
  for (const [key, model] of Object.entries(def.refs)) {
    if (Object.hasOwn(data, key) && !await model.exists({ _id: data[key], owner })) {
      return 'The selected ' + (key === 'projectId' ? 'project' : 'worker') + ' is unavailable.';
    }
  }
}

export async function validateAssignment(def, data, owner, existing = null) {
  if (def === definitions.expenses) {
    const projectId = data.projectId ?? existing?.projectId;
    if (!projectId || !await Project.exists({ _id: projectId, owner }))
      return 'Assign this expense to an available project before saving.';
  }
  if (def === definitions.schedules) {
    const merged = {...(existing?.toObject?.() ?? existing ?? {}), ...data};
    const pairChanged = !existing || String(merged.projectId) !== String(existing.projectId) || String(merged.workerId) !== String(existing.workerId);
    if ((pairChanged || merged.status !== 'Completed') && !await Worker.exists({ _id: merged.workerId, owner, projectId: merged.projectId }))
      return 'The selected worker must belong to the selected project.';
    if (merged.status !== 'Completed') {
      const slot = { owner, workerId: merged.workerId, date: merged.date, time: merged.time, status: { $ne: 'Completed' } };
      if (existing) slot._id = { $ne: existing._id };
      if (await Schedule.exists(slot)) return 'This worker already has a scheduled task at that date and time.';
    }
  }
  if (def === definitions.workers && existing && data.projectId && String(data.projectId) !== String(existing.projectId)) {
    if (await Schedule.exists({ owner, workerId: existing._id, status: { $ne: 'Completed' } }))
      return 'Complete or reassign this worker’s active schedules before moving the worker to another project.';
  }
}
export function serializeRecord(row, def) {
  const item = { id: String(row._id) };
  for (const key of Object.keys(def.fields)) {
    const value = row[key];
    item[key] = key.endsWith('Id') ? (value == null ? null : String(value?._id ?? value)) : value;
  }
  return item;
}

export async function listRecords(def, owner) {
  const rows = await def.model.find({ owner }).sort({ createdAt: -1, _id: -1 }).lean();
  return rows.map(row => serializeRecord(row, def));
}
