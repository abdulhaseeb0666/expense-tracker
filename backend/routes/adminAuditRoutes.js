import Router from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
    getAdminIdentity,
    getAuditOverview,
    getAuditLogs,
    getSuspiciousActivity,
    getUserAuthActivity,
    getActiveSessions
} from "../controllers/adminAuditController.js";

const router = Router();

router.use(...requireAdmin);
router.get("/me", getAdminIdentity);
router.get("/security-overview", getAuditOverview);
router.get("/audit-logs", getAuditLogs);
router.get("/suspicious-activity", getSuspiciousActivity);
router.get("/user-activity/:userId", getUserAuthActivity);
router.get("/active-sessions", getActiveSessions);

export default router;
