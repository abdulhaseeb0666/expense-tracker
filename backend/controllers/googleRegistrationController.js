import {
    verifyGoogleRegistrationOTP,
    completeGoogleRegistration
} from "../services/googleRegistrationService.js";

export const verifyGoogleRegistrationEmail = async (req, res) => {
    try {
        const { registrationId, otp } = req.body;
        const result = await verifyGoogleRegistrationOTP(registrationId, otp);
        if (result.error) {
            return res.status(400).json({ success: false, message: result.error });
        }
        return res.status(200).json({
            success: true,
            message: "Email verified. You can now set your application password.",
            registrationId: result.registrationId
        });
    } catch (error) {
        console.error("Google registration OTP verification failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to verify your email. Please try again." });
    }
};

export const setGoogleRegistrationPassword = async (req, res) => {
    try {
        const { registrationId, password, confirmPassword } = req.body;
        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match." });
        }

        const result = await completeGoogleRegistration(registrationId, password);
        if (result.error) {
            return res.status(400).json({ success: false, message: result.error });
        }

        return res.status(201).json({
            success: true,
            message: "Your account has been created. Please log in.",
            user: result.user
        });
    } catch (error) {
        console.error("Google registration completion failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to complete registration. Please try again." });
    }
};
