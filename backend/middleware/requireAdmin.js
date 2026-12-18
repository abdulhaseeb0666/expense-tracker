import mongoose from "mongoose";
import { authMiddleware } from "./authMiddleware.js";

export const requireAdmin = [
    authMiddleware,
    (req, res, next) => {
        const configuredAdminUserId = String(process.env.ADMIN_USER_ID || "").trim();

        if (!configuredAdminUserId || !mongoose.isValidObjectId(configuredAdminUserId)) {
            return res.status(503).json({
                success: false,
                message: "Admin access has not been configured."
            });
        }

        // Authorize by immutable MongoDB user ID, not email. Profile email changes
        // therefore cannot allow another account to impersonate the administrator.
        if (String(req.user?._id || "") !== configuredAdminUserId) {
            return res.status(403).json({
                success: false,
                message: "You are not permitted to access the admin area."
            });
        }

        next();
    }
];
