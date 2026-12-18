import mongoose from "mongoose";

const googleRegistrationSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    avatar: { type: String, default: "default.png" },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    emailVerified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, { timestamps: true });

export default mongoose.model("GoogleRegistration", googleRegistrationSchema);
