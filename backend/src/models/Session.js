import mongoose from 'mongoose';

// Store only the hash of an unpredictable JWT ID; never store the raw token.
const sessionSchema = new mongoose.Schema({
  tokenIdHash: { type: String, required: true, unique: true, select: false },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });
export default mongoose.model('Session', sessionSchema);
