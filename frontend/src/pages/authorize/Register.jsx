import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { registerUser } from "../../services/authService";
import AuthForm from "../../components/auth/AuthForm";
import AuthHeader from "../../components/auth/AuthHeader";
import AuthLayout from "../../layouts/AuthLayout";

const Register = () => {
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        const error = searchParams.get("error");
        if (error === "google-account-exists") {
            toast.error("An account already exists with this Google email. Please log in.");
        } else if (error === "google-registration-unavailable") {
            toast.error("Google registration could not be completed. Please try again.");
        } else if (error === "google-registration-email-failed") {
            toast.error("We could not send the verification code. Please try again.");
        }
    }, [searchParams]);

    const handleRegister = async (data) => {
        try {
            setLoading(true);
            await registerUser(data);
            navigate("/verify-otp");
        } catch (error) {
            toast.error(error.response?.data?.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout>
            <AuthHeader title="Register" subtitle="Create your account" />
            <AuthForm type="register" onSubmit={handleRegister} />
            {loading && <p className="text-center mt-4 text-sm text-gray-500 bg-gray-100 py-2 rounded shadow">Loading...</p>}
        </AuthLayout>
    );
};

export default Register;
