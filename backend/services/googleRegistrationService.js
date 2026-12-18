import { createHmac, randomInt, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import GoogleRegistration from "../models/GoogleRegistration.js";
import User from "../models/User.js";
import { sendOTP } from "./emailServices.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const hashOTP = (otp) =>
    createHmac("sha256", process.env.JWT_SECRET).update(otp).digest("hex");

export const startGoogleRegistration = async (googleProfile) => {
    const email = googleProfile.email.trim().toLowerCase();
    if (await User.exists({ email })) {
        const error = new Error("An account already exists with this Google email. Please log in.");
        error.code = "ACCOUNT_EXISTS";
        throw error;
    }

    await GoogleRegistration.deleteMany({ email });
    const otp = randomInt(100000, 1000000).toString();
    const pending = await GoogleRegistration.create({
        name: googleProfile.name,
        email,
        avatar: googleProfile.avatar || "default.png",
        otpHash: hashOTP(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS)
    });

    try {
        await sendOTP(email, otp);
    } catch (error) {
        await GoogleRegistration.deleteOne({ _id: pending._id });
        throw error;
    }

    return { registrationId: pending._id.toString(), email };
};

export const verifyGoogleRegistrationOTP = async (registrationId, otp) => {
    if (!/^[a-f0-9]{24}$/i.test(String(registrationId || "")) ||
        !/^\d{6}$/.test(String(otp || ""))) {
        return { error: "Invalid or expired verification request." };
    }

    const pending = await GoogleRegistration.findById(registrationId);
    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
        return { error: "This verification code has expired. Please start registration again." };
    }
    if (pending.emailVerified) return { verified: true, registrationId };

    if (pending.attempts >= MAX_ATTEMPTS) {
        await GoogleRegistration.deleteOne({ _id: pending._id });
        return { error: "Too many incorrect attempts. Please start registration again." };
    }

    const submitted = Buffer.from(hashOTP(otp), "hex");
    const stored = Buffer.from(pending.otpHash, "hex");
    if (submitted.length !== stored.length || !timingSafeEqual(submitted, stored)) {
        pending.attempts += 1;
        if (pending.attempts >= MAX_ATTEMPTS) {
            await GoogleRegistration.deleteOne({ _id: pending._id });
            return { error: "Too many incorrect attempts. Please start registration again." };
        }
        await pending.save();
        return { error: "Incorrect verification code." };
    }

    pending.emailVerified = true;
    pending.otpHash = "VERIFIED";
    pending.expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await pending.save();
    return { verified: true, registrationId };
};

export const completeGoogleRegistration = async (registrationId, password) => {
    if (!/^[a-f0-9]{24}$/i.test(String(registrationId || "")) ||
        typeof password !== "string" || password.length < 8 || password.length > 128) {
        return { error: "Invalid registration details. Password must be at least 8 characters." };
    }

    const pending = await GoogleRegistration.findOne({
        _id: registrationId,
        emailVerified: true,
        otpHash: "VERIFIED",
        expiresAt: { $gt: new Date() }
    });
    if (!pending) return { error: "Email verification has expired. Please register again." };

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({
            name: pending.name,
            email: pending.email,
            avatar: pending.avatar,
            password: passwordHash,
            provider: "google",
            isVerified: true
        });
        await GoogleRegistration.deleteOne({ _id: pending._id });
        return { user: { _id: user._id, name: user.name, email: user.email } };
    } catch (error) {
        if (error.code === 11000) {
            await GoogleRegistration.deleteOne({ _id: pending._id });
            return { error: "An account already exists with this email. Please log in." };
        }
        throw error;
    }
};
