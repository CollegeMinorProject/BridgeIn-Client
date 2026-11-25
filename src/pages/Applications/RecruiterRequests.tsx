import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import { primaryAction, secondaryAction } from "./applicationTypes";

type RequestStatus = "pending" | "approved" | "rejected";
type RecruiterRequest = {
  _id: string;
  user_id: { _id: string; name: string; headline?: string } | null;
  status: RequestStatus;
};
const endpoint = "/api/recruiter-requests";
const labels: Record<RequestStatus, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected" };

export default function RecruiterRequests() {
  const admin = useAuthTokenStore(state => state.user?.role === "admin");
  const [requests, setRequests] = useState<RecruiterRequest[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!admin || busy) return;
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<RecruiterRequest[]>>(endpoint, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setRequests(data.data); })
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load recruiter requests.")); });
    return () => controller.abort();
  }, [admin, busy, revision]);

  async function decide(id: string, status: "approved" | "rejected") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await axiosCall.patch(`${endpoint}/${id}`, { status });
      setRequests(current => current?.map(item => item._id === id ? { ...item, status } : item) ?? null);
    } catch (failure) {
      setError(errorMessage(failure, "Could not update this request."));
    } finally {
      setBusy(false);
    }
  }

  if (!admin) return <Navigate to="/" replace />;

  return (
    <section className="mx-auto max-w-4xl space-y-4 px-4 py-6 font-sans text-zinc-100 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Recruiter Requests</h1>
        <Button type="button" className={secondaryAction} disabled={busy} onClick={() => { setError(""); setRevision(value => value + 1); }}>Refresh</Button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {!requests && !error && <p role="status" className="text-sm text-zinc-400">Loading recruiter requests…</p>}
      {requests?.length === 0 && <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-400">No recruiter requests yet.</p>}
      <ul className="space-y-3">
        {requests?.map(item => (
          <li key={item._id} className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <h2 className="font-semibold">{item.user_id?.name ?? "Account unavailable"}</h2>
                {item.user_id?.headline && <p className="text-sm text-zinc-400">{item.user_id.headline}</p>}
              </div>
              <span className="self-start rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-1 text-xs text-violet-200">{labels[item.status]}</span>
            </div>
            {item.user_id && <Link to={`/profile/${item.user_id._id}`} className="text-sm text-violet-300 underline focus-visible:outline-2">Review profile</Link>}
            {item.status === "pending" && (
              <div className="flex gap-2">
                <Button type="button" className={primaryAction} disabled={busy || !item.user_id} onClick={() => void decide(item._id, "approved")}>Approve</Button>
                <Button type="button" className={secondaryAction} disabled={busy} onClick={() => void decide(item._id, "rejected")}>Reject</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
