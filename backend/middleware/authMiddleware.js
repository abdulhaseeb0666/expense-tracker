import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Session from "../models/Session.js";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";

dotenv.config();

export const authMiddleware = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization || "";
        const match = authorization.match(/^Bearer\\s+(.+)$/i);
        const token = match?.[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please log in."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // A valid JWT is not sufficient by itself: its database session
        // must still exist and must not have expired or been deactivated.
        const session = await Session.findOne({
            user: decoded.id,
            refreshToken: token,
            isActive: true,
            expiresAt: { $gt: new Date() }
        }).select("_id");

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Your session has expired or been revoked. Please log in again."
            });
        }

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found."
            });
        }

        req.user = user;
        req.token = token;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Not authorized. Please log in again."
        });
    }
};

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        success: false,
        message: "Too many requests, please try again later."
    }
});

// Count failed login requests only. Successful credential checks (HTTP 2xx)
// do not consume an attempt. The limit is per client IP address.
export const loginLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Maximum login attempts reached. Please try again after 1 hour."
        });
    }
});
