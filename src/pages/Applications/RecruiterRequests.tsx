import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ClipboardList, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    <section className="mx-auto max-w-4xl space-y-4 px-4 py-6 font-sans text-foreground sm:px-6 sm:py-9 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Recruiter Requests</h1>
        <Button type="button" variant="outline" className={secondaryAction} disabled={busy} onClick={() => { setError(""); setRevision(value => value + 1); }}><RefreshCw aria-hidden="true" /> Refresh</Button>
      </header>
      {error && <p role="alert" className="rounded-lg bridgein-theme bg-error p-3 text-sm text-error-foreground">{error}</p>}
      {!requests && !error && <p role="status" className="text-sm text-muted-foreground">Loading recruiter requests…</p>}
      {requests?.length === 0 && !error && (
        <div className="grid justify-items-center gap-3 rounded-xl border border-border bg-card px-5 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <ClipboardList aria-hidden="true" className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">No recruiter requests yet.</p>
        </div>
      )}
      <ul className="grid gap-3">
        {requests?.map(item => (
          <li key={item._id} className="grid gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <div className="min-w-0 flex-1 wrap-anywhere">
                <h2 className="font-semibold">{item.user_id?.name ?? "Account unavailable"}</h2>
                {item.user_id?.headline && <p className="text-sm text-muted-foreground">{item.user_id.headline}</p>}
              </div>
              <Badge variant={item.status === "pending" ? "secondary" : "outline"} className="rounded-full">{labels[item.status]}</Badge>
            </div>
            {item.user_id && <Link to={`/profile/${item.user_id._id}`} className="w-fit rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Review profile</Link>}
            {item.status === "pending" && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <Button type="button" className={primaryAction} disabled={busy || !item.user_id} onClick={() => void decide(item._id, "approved")}>Approve</Button>
                <Button type="button" variant="outline" className={secondaryAction} disabled={busy} onClick={() => void decide(item._id, "rejected")}>Reject</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
