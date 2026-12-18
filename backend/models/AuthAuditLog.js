import mongoose from "mongoose";

const authAuditLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
        index: true
    },
    email: {
        type: String,
        default: null,
        lowercase: true,
        trim: true
    },
    eventType: {
        type: String,
        required: true,
        index: true
    },
    status: {
        type: String,
        enum: ["SUCCESS", "FAILURE", "BLOCKED", "ERROR"],
        required: true,
        index: true
    },
    ipAddress: {
        type: String,
        default: "unknown",
        index: true
    },
    userAgent: {
        type: String,
        default: "unknown",
        maxlength: 500
    },
    riskLevel: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        default: "LOW",
        index: true
    },
    description: {
        type: String,
        required: true,
        maxlength: 300
    },
    metadata: {
        method: String,
        path: String,
        statusCode: Number
    }
}, {
    timestamps: { createdAt: true, updatedAt: false }
});

authAuditLogSchema.index({ createdAt: -1 });
authAuditLogSchema.index({ user: 1, createdAt: -1 });
authAuditLogSchema.index({ email: 1, createdAt: -1 });
authAuditLogSchema.index({ ipAddress: 1, createdAt: -1 });
authAuditLogSchema.index({ eventType: 1, createdAt: -1 });

const AuthAuditLog = mongoose.model("AuthAuditLog", authAuditLogSchema);
export default AuthAuditLog;
