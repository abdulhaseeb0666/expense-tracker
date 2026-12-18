import Router from "express";
import passport from "../config/passport.js";
import { authMiddleware, authLimiter, loginLimiter } from "../middleware/authMiddleware.js";
import { authAuditMiddleware } from "../middleware/authAuditMiddleware.js";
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
import {
    verifyGoogleRegistrationEmail,
    setGoogleRegistrationPassword
} from "../controllers/googleRegistrationController.js";
import { createLoginChallenge } from "../services/loginOTPService.js";
import { startGoogleRegistration } from "../services/googleRegistrationService.js";

const router = Router();

// Record every request handled by the authentication router, including failures,
// rate-limit responses, OAuth callbacks, OTP verification, and logout.
router.use(authAuditMiddleware);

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
        failureRedirect: "https://expense-tracker-by-ah.vercel.app/login?error=google-account-not-registered"
    }),
    async (req, res) => {
        try {
            const challengeId = await createLoginChallenge(req.user);
            res.redirect(`https://expense-tracker-by-ah.vercel.app/verify-login-otp?challengeId=${encodeURIComponent(challengeId)}`);
        } catch (error) {
            console.error("Google login verification email failed:", error.message);
            res.redirect("https://expense-tracker-by-ah.vercel.app/login?error=verification-email-failed");
        }
    }
);

// Google registration is a separate flow: verify email first, then set an application password.
router.get(
    "/google/register",
    passport.authenticate("google-register", {
        scope: ["profile", "email"],
        prompt: "select_account"
    })
);

router.get(
    "/google/register/callback",
    passport.authenticate("google-register", {
        session: false,
        failureRedirect: "https://expense-tracker-by-ah.vercel.app/register?error=google-registration-unavailable"
    }),
    async (req, res) => {
        try {
            const result = await startGoogleRegistration(req.user);
            res.redirect(
                `https://expense-tracker-by-ah.vercel.app/verify-google-registration?registrationId=${encodeURIComponent(result.registrationId)}&email=${encodeURIComponent(result.email)}`
            );
        } catch (error) {
            console.error("Google registration initiation failed:", error.message);
            const errorCode = error.code === "ACCOUNT_EXISTS"
                ? "google-account-exists"
                : "google-registration-email-failed";
            res.redirect(`https://expense-tracker-by-ah.vercel.app/register?error=${errorCode}`);
        }
    }
);

router.post("/verify-google-registration-email", authLimiter, verifyGoogleRegistrationEmail);
router.post("/complete-google-registration", authLimiter, setGoogleRegistrationPassword);

router.post("/verify-email-otp", authLimiter, validate, verifyEmailOTP);
router.post("/verify-login-otp", authLimiter, validate, verifyLoginOTP);
router.post("/register-email", registerValidation, authLimiter, validate, registerWithEmail);
router.post("/login", loginLimiter, loginValidation, authLimiter, validate, login);
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, getMe);

export default router;
