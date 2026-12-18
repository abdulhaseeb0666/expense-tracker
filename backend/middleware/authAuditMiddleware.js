import { recordAuthEvent } from "../services/authAuditService.js";

export const authAuditMiddleware = (req, res, next) => {
    res.once("finish", () => {
        void recordAuthEvent({
            req,
            statusCode: res.statusCode,
            responseLocation: res.getHeader("location")
        });
    });
    next();
};
