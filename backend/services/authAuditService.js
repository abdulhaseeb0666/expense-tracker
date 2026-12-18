import AuthAuditLog from "../models/AuthAuditLog.js";

const classifyEvent = (path, statusCode) => {
    const normalized = String(path || "").toLowerCase();

    if (normalized.includes("verify-login-otp")) return statusCode < 400 ? "LOGIN_SUCCESS" : "LOGIN_OTP_FAILURE";
    if (normalized.includes("login")) return statusCode === 429 ? "LOGIN_BLOCKED" : statusCode < 400 ? "LOGIN_CHALLENGE_CREATED" : "LOGIN_FAILURE";
    if (normalized.includes("google")) return statusCode < 400 ? "GOOGLE_AUTH" : "GOOGLE_AUTH_FAILURE";
    if (normalized.includes("register") || normalized.includes("verify-email-otp")) return statusCode < 400 ? "REGISTRATION_ACTIVITY" : "REGISTRATION_FAILURE";
    if (normalized.includes("logout")) return statusCode < 400 ? "LOGOUT" : "LOGOUT_FAILURE";
    if (normalized.includes("me")) return statusCode < 400 ? "AUTHENTICATED_PROFILE_ACCESS" : "AUTHORIZATION_FAILURE";
    if (statusCode === 401 || statusCode === 403) return "AUTHORIZATION_FAILURE";
    return "AUTH_REQUEST";
};

const statusForCode = (statusCode) => {
    if (statusCode === 429) return "BLOCKED";
    if (statusCode >= 500) return "ERROR";
    if (statusCode >= 400) return "FAILURE";
    return "SUCCESS";
};

const initialRisk = (statusCode) => {
    if (statusCode === 429) return "HIGH";
    if (statusCode === 401 || statusCode === 403) return "MEDIUM";
    if (statusCode >= 500) return "MEDIUM";
    return "LOW";
};

export const recordAuthEvent = async ({ req, statusCode }) => {
    try {
        const path = String(req.originalUrl || req.path || "").split("?")[0].slice(0, 180);
        const emailValue = req.body?.email || req.user?.email || null;
        const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase().slice(0, 254) : null;
        const ipAddress = String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 64);
        const event = await AuthAuditLog.create({
            user: req.user?._id || null,
            email,
            eventType: classifyEvent(path, statusCode),
            status: statusForCode(statusCode),
            ipAddress,
            userAgent: String(req.get("user-agent") || "unknown").slice(0, 500),
            riskLevel: initialRisk(statusCode),
            description: `${req.method} ${path} returned HTTP ${statusCode}`.slice(0, 300),
            metadata: {
                method: String(req.method || "").slice(0, 10),
                path,
                statusCode
            }
        });

        if (statusCode >= 400) {
            const windowStart = new Date(Date.now() - 15 * 60 * 1000);
            const repeatedFailures = await AuthAuditLog.countDocuments({
                createdAt: { $gte: windowStart },
                status: { $in: ["FAILURE", "BLOCKED"] },
                $or: [
                    { ipAddress },
                    ...(email ? [{ email }] : [])
                ]
            });

            if (repeatedFailures >= 5) {
                await AuthAuditLog.updateMany(
                    {
                        createdAt: { $gte: windowStart },
                        status: { $in: ["FAILURE", "BLOCKED"] },
                        $or: [
                            { ipAddress },
                            ...(email ? [{ email }] : [])
                        ]
                    },
                    { $set: { riskLevel: "HIGH" } }
                );
            }
        }

        return event;
    } catch (error) {
        // Authentication must continue even if the audit database write fails.
        console.error("Authentication audit logging failed:", error.message);
        return null;
    }
};
