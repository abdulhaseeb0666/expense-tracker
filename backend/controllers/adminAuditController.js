import mongoose from "mongoose";
import AuthAuditLog from "../models/AuthAuditLog.js";
import Session from "../models/Session.js";

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\const parseDate = (value) => {");

const parseDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const buildLogFilter = (query) => {
    const filter = {};
    if (query.eventType) filter.eventType = String(query.eventType).slice(0, 60);
    if (query.status) filter.status = String(query.status).toUpperCase();
    if (query.riskLevel) filter.riskLevel = String(query.riskLevel).toUpperCase();
    if (query.email) filter.email = { $regex: escapeRegex(String(query.email).slice(0, 254)), $options: "i" };
    if (query.ipAddress) filter.ipAddress = { $regex: escapeRegex(String(query.ipAddress).slice(0, 64)), $options: "i" };

    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to) {
        filter.createdAt = {};
        if (from) filter.createdAt.$gte = from;
        if (to) filter.createdAt.$lte = to;
    }
    return filter;
};

export const getAdminIdentity = async (req, res) => {
    res.status(200).json({
        success: true,
        admin: {
            name: req.user.name,
            email: req.user.email
        }
    });
};

export const getAuditOverview = async (req, res) => {
    try {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const [total, last24Hours, failed, blocked, highRisk, activeSessions] = await Promise.all([
            AuthAuditLog.countDocuments({}),
            AuthAuditLog.countDocuments({ createdAt: { $gte: since } }),
            AuthAuditLog.countDocuments({ status: "FAILURE" }),
            AuthAuditLog.countDocuments({ status: "BLOCKED" }),
            AuthAuditLog.countDocuments({ riskLevel: { $in: ["HIGH", "CRITICAL"] } }),
            Session.countDocuments({ isActive: true, expiresAt: { $gt: new Date() } })
        ]);

        const recentEvents = await AuthAuditLog.find({})
            .sort({ createdAt: -1 })
            .limit(8)
            .select("email eventType status riskLevel ipAddress createdAt");

        res.status(200).json({
            success: true,
            overview: { total, last24Hours, failed, blocked, highRisk, activeSessions },
            recentEvents
        });
    } catch (error) {
        console.error("Admin audit overview failed:", error.message);
        res.status(500).json({ success: false, message: "Unable to load security overview." });
    }
};

export const getAuditLogs = async (req, res) => {
    try {
        const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
        const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
        const filter = buildLogFilter(req.query);

        const [logs, total] = await Promise.all([
            AuthAuditLog.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate("user", "name email")
                .lean(),
            AuthAuditLog.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            logs,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        console.error("Admin audit log query failed:", error.message);
        res.status(500).json({ success: false, message: "Unable to load authentication logs." });
    }
};

export const getSuspiciousActivity = async (req, res) => {
    try {
        const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 50));
        const logs = await AuthAuditLog.find({
            riskLevel: { $in: ["HIGH", "CRITICAL"] }
        })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate("user", "name email")
            .lean();

        res.status(200).json({ success: true, logs });
    } catch (error) {
        console.error("Suspicious activity query failed:", error.message);
        res.status(500).json({ success: false, message: "Unable to load suspicious activity." });
    }
};

export const getUserAuthActivity = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.userId)) {
            return res.status(400).json({ success: false, message: "Invalid user ID." });
        }

        const logs = await AuthAuditLog.find({ user: req.params.userId })
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        res.status(200).json({ success: true, logs });
    } catch (error) {
        console.error("User authentication history query failed:", error.message);
        res.status(500).json({ success: false, message: "Unable to load user activity." });
    }
};

export const getActiveSessions = async (req, res) => {
    try {
        const sessions = await Session.find({
            isActive: true,
            expiresAt: { $gt: new Date() }
        })
            .select("user createdAt expiresAt")
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        res.status(200).json({ success: true, sessions });
    } catch (error) {
        console.error("Admin active sessions query failed:", error.message);
        res.status(500).json({ success: false, message: "Unable to load active sessions." });
    }
};
