import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { FiActivity, FiAlertTriangle, FiCheckCircle, FiClock, FiRefreshCw, FiShield, FiUsers } from "react-icons/fi";
import Loader from "../../components/common/Loader";
import {
    getAdminIdentity,
    getAuditLogs,
    getSecurityOverview,
    getSuspiciousActivity,
    getActiveSessions
} from "../../services/adminAuditService";

const cardItems = [
    { key: "total", label: "Recorded events", icon: FiActivity },
    { key: "last24Hours", label: "Last 24 hours", icon: FiClock },
    { key: "failed", label: "Failed requests", icon: FiAlertTriangle },
    { key: "blocked", label: "Blocked requests", icon: FiShield },
    { key: "highRisk", label: "High-risk events", icon: FiAlertTriangle },
    { key: "activeSessions", label: "Active sessions", icon: FiUsers }
];

const badgeClass = (value) => {
    if (["SUCCESS", "LOW"].includes(value)) return "bg-emerald-100 text-emerald-700";
    if (["BLOCKED", "HIGH", "CRITICAL", "ERROR"].includes(value)) return "bg-red-100 text-red-700";
    return "bg-amber-100 text-amber-700";
};

const SecurityDashboard = () => {
    const [admin, setAdmin] = useState(null);
    const [overview, setOverview] = useState(null);
    const [logs, setLogs] = useState([]);
    const [suspicious, setSuspicious] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [filters, setFilters] = useState({ email: "", ipAddress: "", status: "", riskLevel: "" });
    const [loading, setLoading] = useState(true);
    const [authorized, setAuthorized] = useState(null);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async (page = 1) => {
        setLoading(true);
        setError("");
        try {
            const params = Object.fromEntries(Object.entries({ ...filters, page, limit: 25 }).filter(([, value]) => value !== ""));
            const [overviewData, logData, suspiciousData, sessionData] = await Promise.all([
                getSecurityOverview(),
                getAuditLogs(params),
                getSuspiciousActivity(),
                getActiveSessions()
            ]);
            setOverview(overviewData.overview);
            setLogs(logData.logs || []);
            setPagination(logData.pagination || { page: 1, pages: 1, total: 0 });
            setSuspicious(suspiciousData.logs || []);
            setSessions(sessionData.sessions || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load security data.");
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        let mounted = true;
        getAdminIdentity()
            .then((data) => {
                if (mounted) {
                    setAdmin(data.admin);
                    setAuthorized(true);
                }
            })
            .catch((requestError) => {
                if (mounted) {
                    setAuthorized(false);
                    setError(requestError.response?.data?.message || "Admin access denied.");
                    setLoading(false);
                }
            });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        if (authorized) loadDashboard(1);
    }, [authorized, loadDashboard]);

    if (authorized === null || loading && authorized) return <Loader />;
    if (authorized === false) return <Navigate to="/dashboard" replace />;

    const refresh = () => loadDashboard(pagination.page);

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
                            <FiShield /> Security Center
                        </div>
                        <h1 className="text-3xl font-bold">Authentication monitoring</h1>
                        <p className="mt-2 text-sm text-slate-400">Private administrator area · {admin?.email}</p>
                    </div>
                    <button onClick={refresh} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800">
                        <FiRefreshCw /> Refresh
                    </button>
                </header>

                {error && <div className="rounded-lg border border-red-800 bg-red-950/60 p-4 text-sm text-red-200">{error}</div>}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {cardItems.map(({ key, label, icon: Icon }) => (
                        <article key={key} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                            <div className="flex items-center justify-between text-slate-400">
                                <span className="text-sm">{label}</span><Icon className="text-xl text-cyan-400" />
                            </div>
                            <p className="mt-3 text-3xl font-bold">{overview?.[key] ?? "—"}</p>
                        </article>
                    ))}
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <div className="mb-4 flex items-center gap-2">
                        <FiAlertTriangle className="text-amber-400" />
                        <h2 className="text-lg font-semibold">Suspicious activity</h2>
                        <span className="rounded-full bg-red-950 px-2 py-1 text-xs text-red-300">{suspicious.length}</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Time</th><th>Email</th><th>Event</th><th>IP address</th><th>Status</th><th>Risk</th></tr></thead>
                            <tbody className="divide-y divide-slate-800">
                                {suspicious.map((log) => <tr key={log._id}>
                                    <td className="py-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                                    <td>{log.email || "Unknown"}</td><td>{log.eventType}</td><td>{log.ipAddress}</td>
                                    <td><span className={`rounded-full px-2 py-1 text-xs ${badgeClass(log.status)}`}>{log.status}</span></td>
                                    <td><span className={`rounded-full px-2 py-1 text-xs ${badgeClass(log.riskLevel)}`}>{log.riskLevel}</span></td>
                                </tr>)}
                                {!suspicious.length && <tr><td colSpan="6" className="py-6 text-center text-slate-500">No high-risk events have been recorded.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold">Authentication audit log</h2>
                        <span className="text-sm text-slate-400">{pagination.total} records</span>
                    </div>
                    <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <input aria-label="Filter by email" placeholder="Filter email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-cyan-500" />
                        <input aria-label="Filter by IP" placeholder="Filter IP address" value={filters.ipAddress} onChange={(e) => setFilters({ ...filters, ipAddress: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-cyan-500" />
                        <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"><option value="">All statuses</option><option>SUCCESS</option><option>FAILURE</option><option>BLOCKED</option><option>ERROR</option></select>
                        <select aria-label="Filter by risk" value={filters.riskLevel} onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"><option value="">All risk levels</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Time</th><th>Email</th><th>Event</th><th>IP address</th><th>HTTP</th><th>Status</th><th>Risk</th></tr></thead>
                            <tbody className="divide-y divide-slate-800">
                                {logs.map((log) => <tr key={log._id}>
                                    <td className="py-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td><td>{log.email || log.user?.email || "Unknown"}</td><td>{log.eventType}</td><td>{log.ipAddress}</td><td>{log.metadata?.statusCode ?? "—"}</td>
                                    <td><span className={`rounded-full px-2 py-1 text-xs ${badgeClass(log.status)}`}>{log.status}</span></td><td><span className={`rounded-full px-2 py-1 text-xs ${badgeClass(log.riskLevel)}`}>{log.riskLevel}</span></td>
                                </tr>)}
                                {!logs.length && <tr><td colSpan="7" className="py-6 text-center text-slate-500">No authentication events found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-5 flex items-center justify-between text-sm text-slate-400">
                        <span>Page {pagination.page} of {Math.max(1, pagination.pages)}</span>
                        <div className="flex gap-2">
                            <button disabled={pagination.page <= 1} onClick={() => loadDashboard(pagination.page - 1)} className="rounded-lg border border-slate-700 px-3 py-2 disabled:opacity-40">Previous</button>
                            <button disabled={pagination.page >= pagination.pages} onClick={() => loadDashboard(pagination.page + 1)} className="rounded-lg border border-slate-700 px-3 py-2 disabled:opacity-40">Next</button>
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><FiCheckCircle className="text-cyan-400" /> Active sessions</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">User</th><th>Email</th><th>Created</th><th>Expires</th></tr></thead>
                            <tbody className="divide-y divide-slate-800">
                                {sessions.map((session) => <tr key={session._id}><td className="py-3">{session.user?.name || "Unknown"}</td><td>{session.user?.email || "Unknown"}</td><td>{new Date(session.createdAt).toLocaleString()}</td><td>{new Date(session.expiresAt).toLocaleString()}</td></tr>)}
                                {!sessions.length && <tr><td colSpan="4" className="py-6 text-center text-slate-500">No active sessions.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>
                <p className="text-xs text-slate-500">Audit records are read-only in this dashboard. Suspicious classifications are heuristic signals and should be reviewed before taking action.</p>
            </div>
        </main>
    );
};

export default SecurityDashboard;
