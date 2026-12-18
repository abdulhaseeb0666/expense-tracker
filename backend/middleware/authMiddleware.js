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

// Count every request to the login endpoint, before validation or credential checks.
// The first five requests are allowed; every later request from the same IP is
// rejected until the one-hour window expires.
const LOGIN_WINDOW_MS = 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map();

export const loginLimiter = (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    let record = loginAttempts.get(key);

    if (!record || now >= record.resetAt) {
        record = {
            count: 0,
            resetAt: now + LOGIN_WINDOW_MS
        };
    }

    if (record.count >= MAX_LOGIN_ATTEMPTS) {
        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((record.resetAt - now) / 1000)
        );

        res.set("Retry-After", String(retryAfterSeconds));
        res.set("RateLimit-Limit", String(MAX_LOGIN_ATTEMPTS));
        res.set("RateLimit-Remaining", "0");

        return res.status(429).json({
            success: false,
            message: "Maximum login attempts reached. Please try again after 1 hour."
        });
    }

    record.count += 1;
    loginAttempts.set(key, record);

    res.set("RateLimit-Limit", String(MAX_LOGIN_ATTEMPTS));
    res.set("RateLimit-Remaining", String(MAX_LOGIN_ATTEMPTS - record.count));
    next();
};

// Remove expired entries periodically so the in-memory store does not grow indefinitely.
const loginAttemptsCleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of loginAttempts) {
        if (now >= record.resetAt) loginAttempts.delete(key);
    }
}, 10 * 60 * 1000);
loginAttemptsCleanup.unref();
