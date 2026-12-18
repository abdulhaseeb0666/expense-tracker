import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { verifyGoogleRegistrationEmail } from "../../services/authService";

const VerifyGoogleRegistration = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const registrationId = params.get("registrationId");
    const email = params.get("email") || "";
    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        try {
            await verifyGoogleRegistrationEmail({ registrationId, otp });
            toast.success("Email verified. Now create your application password.");
            navigate(`/set-google-password?registrationId=${encodeURIComponent(registrationId)}`);
        } catch (err) {
            setError(err.response?.data?.message || "Email verification failed.");
        } finally {
            setLoading(false);
        }
    };

    if (!registrationId) {
        return <main className="min-h-screen grid place-items-center p-6"><p>Registration request is missing. Please start again.</p></main>;
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg space-y-5">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-slate-800">Verify your email</h1>
                    <p className="mt-2 text-sm text-slate-500">Enter the six-digit code sent to {email || "your Google email"}.</p>
                </div>
                <input
                    aria-label="Verification code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-xl tracking-[0.5em] outline-none focus:border-emerald-600"
                />
                {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
                <button disabled={loading || otp.length !== 6} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-60">
                    {loading ? "Verifying..." : "Verify email"}
                </button>
            </form>
        </main>
    );
};

export default VerifyGoogleRegistration;
