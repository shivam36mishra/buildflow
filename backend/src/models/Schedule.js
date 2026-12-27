import mongoose from 'mongoose';
const scheduleSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  task: { type: String, required: true, trim: true, maxlength: 200 },
  date: { type: String, required: true },
  time: { type: String, required: true },
  status: { type: String, enum: ['Completed', 'In Progress', 'Delayed'], required: true },
}, { timestamps: true });
scheduleSchema.index({ owner: 1, projectId: 1 });
scheduleSchema.index({ owner: 1, workerId: 1 });
scheduleSchema.index({ owner: 1, workerId: 1, date: 1, time: 1, status: 1 });
export default mongoose.model('Schedule', scheduleSchema);
