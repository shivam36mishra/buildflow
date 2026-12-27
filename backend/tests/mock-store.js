// Test-only Mongoose fixture. Never import this file from production startup.
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Project from '../src/models/Project.js';
import Worker from '../src/models/Worker.js';
import Schedule from '../src/models/Schedule.js';
import Expense from '../src/models/Expense.js';
import Session from '../src/models/Session.js';
import User from '../src/models/User.js';
const uid = () => new mongoose.Types.ObjectId().toHexString();
export const first = uid(), second = uid();
export const initialPassword = 'TestingPass123';
export const userRows = [
  { _id: first, name: 'First', email: 'first@example.test', role: 'Site Manager', password: await bcrypt.hash(initialPassword, 4), tokenVersion: 0 },
  { _id: second, name: 'Second', email: 'second@example.test', role: 'Site Manager', password: await bcrypt.hash(initialPassword, 4), tokenVersion: 0 },
];
export const rows = new Map();
const matches = (row, query) => Object.entries(query).every(([key, value]) =>
  value === null ? row[key] == null : value && typeof value === 'object' && '$ne' in value ? String(row[key]) !== String(value.$ne) : value && typeof value === 'object' && '$gt' in value ? row[key] > value.$gt : String(row[key]) === String(value));
function mockModel(Model) {
  const records = [];
  rows.set(Model, records);
  Model.find = query => {
    const result = records.filter(row => matches(row, query));
    return { sort: () => ({ lean: async () => result, then: (resolve, reject) => Promise.resolve(result).then(resolve, reject) }) };
  };
  Model.findOne = async query => records.find(row => matches(row, query)) ?? null;
  Model.exists = async query => records.find(row => matches(row, query)) ?? null;
  Model.create = async data => {
    const document = new Model(data);
    await document.validate();
    const row = document.toObject();
    records.push(row);
    return row;
  };
  Model.findOneAndUpdate = async (query, update, options) => {
    const row = records.find(row => matches(row, query));
    if (!row) return null;
    assert.equal(options.runValidators, true);
    const updated = new Model({ ...row, ...update.$set });
    await updated.validate();
    Object.assign(row, updated.toObject());
    return row;
  };
  Model.findOneAndDelete = async query => {
    const index = records.findIndex(row => matches(row, query));
    return index < 0 ? null : records.splice(index, 1)[0];
  };
}
for (const Model of [Project, Worker, Schedule, Expense, Session]) mockModel(Model);
Session.deleteOne = async query => ({ deletedCount: (await Session.findOneAndDelete(query)) ? 1 : 0 });
User.create = async data => {
  const document = new User(data);
  await document.validate();
  const row = { ...document.toObject(), _id: String(document._id) };
  userRows.push(row); return row;
};
User.findById = id => ({ select: async () => userRows.find(u => u._id === String(id)) ?? null });
User.findOne = query => ({ select: async () => userRows.find(u => matches(u, query)) ?? null });
User.exists = async query => userRows.find(u => matches(u, query)) ?? null;
User.findOneAndUpdate = async (query, update, options) => {
  assert.equal(options.runValidators, true);
  const row = userRows.find(u => matches(u, query));
  if (!row) return null;
  for (const [key, value] of Object.entries(update.$set)) {
    if (key.startsWith('preferences.')) { row.preferences ??= {}; row.preferences[key.split('.')[1]] = value; }
    else row[key] = value;
  }
  for (const key of Object.keys(update.$unset || {})) delete row[key];
  return row;
};
User.updateOne = async (query, update) => {
  const row = userRows.find(u => matches(u, query));
  if (!row) return { modifiedCount: 0 };
  Object.assign(row, update.$set);
  for (const key of Object.keys(update.$unset || {})) delete row[key];
  if (update.$inc?.tokenVersion) row.tokenVersion = (row.tokenVersion ?? 0) + update.$inc.tokenVersion;
  return { modifiedCount: 1 };
};

