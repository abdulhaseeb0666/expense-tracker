import Router from "express";
import passport from "../config/passport.js";
import { authMiddleware, authLimiter } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { registerValidation, loginValidation } from "../validation/authValidation.js";
import {
    verifyEmailOTP,
    verifyLoginOTP,
    registerWithEmail,
    login,
    logout,
    getMe
} from "../controllers/authController.js";
import { createLoginChallenge } from "../services/loginOTPService.js";

const router = Router();

router.get(
    "/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
        prompt: "select_account"
    })
);

router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect:
            "https://expense-tracker-by-ah.vercel.app/login?error=google-account-not-registered"
    }),
    async (req, res) => {
        try {
            const challengeId = await createLoginChallenge(req.user);
            res.redirect(
                `https://expense-tracker-by-ah.vercel.app/verify-login-otp?challengeId=${encodeURIComponent(challengeId)}`
            );
        } catch (error) {
            console.error("Google login verification email failed:", error.message);
            res.redirect("https://expense-tracker-by-ah.vercel.app/login?error=verification-email-failed");
        }
    }
);

router.post("/verify-email-otp", authLimiter, validate, verifyEmailOTP);
router.post("/verify-login-otp", authLimiter, validate, verifyLoginOTP);
router.post("/register-email", registerValidation, authLimiter, validate, registerWithEmail);
router.post("/login", loginValidation, authLimiter, validate, login);
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, getMe);

export default router;
