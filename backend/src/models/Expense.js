import mongoose from 'mongoose';
const expenseSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // Optional in storage for pre-upgrade expenses; required for new API writes.
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  date: { type: String, required: true },
  description: { type: String, required: true, trim: true, maxlength: 200 },
  category: { type: String, enum: ['Materials', 'Labour', 'Equipment', 'Transportation', 'Other'], required: true },
  amount: { type: Number, required: true, min: 0.01, max: 1e12 },
  status: { type: String, enum: ['Paid', 'Pending'], required: true },
}, { timestamps: true });
expenseSchema.index({ owner: 1, projectId: 1 });
export default mongoose.model('Expense', expenseSchema);
