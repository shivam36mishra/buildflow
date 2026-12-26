import mongoose from 'mongoose';
const workerSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 200 },
  role: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 60 },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  location: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ['Active', 'On Leave', 'Inactive'], required: true },
  attendance: { type: Number, min: 0, max: 100, required: true },
}, { timestamps: true });
workerSchema.index({ owner: 1, projectId: 1 });
export default mongoose.model('Worker', workerSchema);
