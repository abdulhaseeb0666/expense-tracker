import api from "../api/axios";

export const getAdminIdentity = async () => (await api.get("/admin/me")).data;
export const getSecurityOverview = async () => (await api.get("/admin/security-overview")).data;
export const getAuditLogs = async (params = {}) => (await api.get("/admin/audit-logs", { params })).data;
export const getSuspiciousActivity = async () => (await api.get("/admin/suspicious-activity")).data;
export const getActiveSessions = async () => (await api.get("/admin/active-sessions")).data;
