import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, default: 'Site Manager' },
  designation: { type: String, maxlength: 80 },
  theme: { type: String, enum: ['light', 'dark'], default: 'light' },
  preferences: {
    projectUpdates: { type: Boolean, default: true },
    budgetAlerts: { type: Boolean, default: true },
    scheduleAlerts: { type: Boolean, default: false },
    emailReports: { type: Boolean, default: false },
  },
  emailVerifiedAt: { type: Date, default: null },
  verifyTokenHash: { type: String, select: false },
  verifyTokenExpiresAt: { type: Date, select: false },
  resetTokenHash: { type: String, select: false },
  resetTokenExpiresAt: { type: Date, select: false },
  tokenVersion: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.index({ verifyTokenHash: 1 }, { sparse: true });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
