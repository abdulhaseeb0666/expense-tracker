import { authMiddleware } from "./authMiddleware.js";

export const requireAdmin = [
    authMiddleware,
    (req, res, next) => {
        const configuredAdminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();

        if (!configuredAdminEmail) {
            return res.status(503).json({
                success: false,
                message: "Admin access has not been configured."
            });
        }

        const authenticatedEmail = String(req.user?.email || "").trim().toLowerCase();

        if (!authenticatedEmail || authenticatedEmail !== configuredAdminEmail) {
            return res.status(403).json({
                success: false,
                message: "You are not permitted to access the admin area."
            });
        }

        next();
    }
];
