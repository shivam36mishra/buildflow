import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  budget: { type: String, required: true },
  timeline: { type: String, required: true },
  status: { type: String, enum: ['On Track', 'At Risk', 'Completed'], default: 'On Track' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

projectSchema.index({ owner: 1, createdAt: -1 });

export default mongoose.model('Project', projectSchema);
