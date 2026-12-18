import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";
import LoginOTP from "../models/LoginOTP.js";
import Session from "../models/Session.js";
import { sendLoginOTP } from "./emailServices.js";
import jwt from "jsonwebtoken";

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashChallenge = (value) =>
    createHash("sha256").update(value).digest("hex");

const hashOTP = (value) =>
    createHmac("sha256", process.env.JWT_SECRET).update(value).digest("hex");

export const createLoginChallenge = async (user) => {
    const challengeId = randomBytes(32).toString("hex");
    const otp = randomInt(100000, 1000000).toString();

    const challenge = await LoginOTP.create({
        user: user._id,
        challengeHash: hashChallenge(challengeId),
        otpHash: hashOTP(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS)
    });

    try {
        await sendLoginOTP(user.email, otp);
    } catch (error) {
        await LoginOTP.deleteOne({ _id: challenge._id });
        throw error;
    }

    return challengeId;
};

export const verifyLoginChallenge = async (challengeId, otp) => {
    if (
        typeof challengeId !== "string" ||
        !/^[a-f0-9]{64}$/i.test(challengeId) ||
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp)
    ) {
        return { error: "Invalid or expired verification request." };
    }

    const challengeHash = hashChallenge(challengeId);
    const challenge = await LoginOTP.findOne({ challengeHash });

    if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
        if (challenge) await LoginOTP.deleteOne({ _id: challenge._id });
        return { error: "Invalid or expired verification request." };
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
        await LoginOTP.deleteOne({ _id: challenge._id });
        return { error: "Too many incorrect attempts. Please log in again." };
    }

    const submittedHash = Buffer.from(hashOTP(otp), "hex");
    const storedHash = Buffer.from(challenge.otpHash, "hex");

    if (!timingSafeEqual(submittedHash, storedHash)) {
        challenge.attempts += 1;
        if (challenge.attempts >= MAX_ATTEMPTS) {
            await LoginOTP.deleteOne({ _id: challenge._id });
            return { error: "Too many incorrect attempts. Please log in again." };
        }
        await challenge.save();
        return { error: "Incorrect verification code." };
    }

    // Consume the challenge atomically so the same OTP cannot be used twice.
    const consumed = await LoginOTP.findOneAndDelete({
        _id: challenge._id,
        otpHash: challenge.otpHash
    });

    if (!consumed) {
        return { error: "This verification code has already been used." };
    }

    const user = await (await import("../models/User.js")).default.findById(challenge.user);
    if (!user) return { error: "Account could not be found." };

    const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );

    await Session.create({
        user: user._id,
        refreshToken: token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    return {
        token,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email
        }
    };
};
