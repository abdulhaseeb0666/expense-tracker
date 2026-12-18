import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { completeGoogleRegistration } from "../../services/authService";

const SetGooglePassword = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const registrationId = params.get("registrationId");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        setLoading(true);
        try {
            await completeGoogleRegistration({ registrationId, password, confirmPassword });
            toast.success("Account created successfully. Please log in.");
            navigate("/login");
        } catch (err) {
            setError(err.response?.data?.message || "Could not create your account.");
        } finally {
            setLoading(false);
        }
    };

    if (!registrationId) {
        return <main className="min-h-screen grid place-items-center p-6"><p>Registration session is missing. Please start again.</p></main>;
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg space-y-5">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-slate-800">Create your password</h1>
                    <p className="mt-2 text-sm text-slate-500">Your email is verified. Set an application password to use with email login.</p>
                </div>
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Application password</label>
                    <input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600" placeholder="At least 8 characters" />
                </div>
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Confirm password</label>
                    <input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600" placeholder="Re-enter your password" />
                </div>
                {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
                <button disabled={loading} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-60">
                    {loading ? "Creating account..." : "Create account"}
                </button>
                <p className="text-center text-xs text-slate-500">Your password is securely hashed before it is stored.</p>
                <p className="text-center text-sm"><Link to="/login" className="text-emerald-700 hover:underline">Return to login</Link></p>
            </form>
        </main>
    );
};

export default SetGooglePassword;
