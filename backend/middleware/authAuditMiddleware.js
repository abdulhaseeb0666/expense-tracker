import { recordAuthEvent } from "../services/authAuditService.js";

export const authAuditMiddleware = (req, res, next) => {
    res.once("finish", () => {
        void recordAuthEvent({ req, statusCode: res.statusCode });
    });
    next();
};
