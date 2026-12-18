import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import useAuth from "../../hooks/useAuth";
import { verifyLoginOTP } from "../../services/authService";

const LoginOTP = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { setUser } = useAuth();

    const challengeId =
        location.state?.challengeId || searchParams.get("challengeId");
    const email = location.state?.email || "";

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!challengeId) {
            setError("Your login verification has expired. Please log in again.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const data = await verifyLoginOTP({ challengeId, otp });
            localStorage.setItem("token", data.token);
            setUser(data.user);
            toast.success("Login successful.");
            navigate("/dashboard", { replace: true });
        } catch (err) {
            setError(err.response?.data?.message || "Unable to verify the code.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-green-50 via-white to-emerald-50 px-4 py-8">
            <div className="w-full max-w-md rounded-2xl border border-green-100 bg-white/95 p-6 shadow-2xl sm:p-8">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-8 w-8">
                            <path strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.9 4.3a2.2 2.2 0 002.2 0L21 8M5 6h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">Verify your login</h1>
                    <p className="mt-2 text-sm text-gray-500">
                        Enter the 6-digit code we sent to your registered email
                        {email ? <span className="mt-1 block font-medium text-gray-700">{email}</span> : "."}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label htmlFor="login-otp" className="mb-2 block text-sm font-medium text-gray-700">
                            Verification code
                        </label>
                        <input
                            id="login-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            value={otp}
                            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="123456"
                            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-center text-xl font-semibold tracking-[0.5em] outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        />
                    </div>

                    {error && (
                        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6 || !challengeId}
                        className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white shadow-md transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Verifying..." : "Verify and sign in"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-500">
                    Code expires in 5 minutes.{" "}
                    <Link to="/login" className="font-medium text-emerald-700 hover:underline">
                        Back to login
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default LoginOTP;
