import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import { primaryAction, secondaryAction, statusLabels, type Application } from "./applicationTypes";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const week = 7 * 24 * 60 * 60 * 1000;
const endpoint = "/api/applications";

function localInputDate(value: number) {
  const date = new Date(value);
  return new Date(value - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function Applications({ recruiter = false }: { recruiter?: boolean }) {
  const role = useAuthTokenStore(state => state.user?.role);
  const allowed = recruiter ? role === "recruiter" || role === "employer" : role === "candidate";
  const [items, setItems] = useState<Application[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!allowed || busy) return;
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      const pending = new AbortController();
      controller = pending;
      void axiosCall.get<ApiEnvelope<Application[]>>(`${endpoint}/${recruiter ? "recruiter" : "mine"}`, { signal: pending.signal })
        .then(response => { if (!pending.signal.aborted) { setItems(response.data.data); setNow(Date.now()); } })
        .catch(failure => { if (!pending.signal.aborted) setError(errorMessage(failure, "Could not load applications.")); });
    }
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 15_000);
    window.addEventListener("focus", refresh);
    return () => {
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [allowed, recruiter, revision, busy]);

  async function change(id: string, action: "status" | "interview" | "cancel", value?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const url = `${endpoint}/${id}/${action}`;
      const { data } = action === "interview"
        ? await axiosCall.post<ApiEnvelope<Partial<Application>>>(url, { scheduledAt: value })
        : await axiosCall.patch<ApiEnvelope<Partial<Application>>>(url, action === "status" ? { status: value } : {});
      setItems(current => current?.map(item => item._id === id ? { ...item, ...data.data } : item) ?? null);
      setScheduleId(null);
      setCancelId(null);
      setNotice(action === "interview" ? "Interview scheduled." : action === "cancel" ? "Application cancelled." : "Application updated.");
    } catch (failure) {
      setError(errorMessage(failure, "Could not update the application."));
    } finally {
      setBusy(false);
    }
  }

  function schedule(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("interviewAt");
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return;
    void change(id, "interview", date.toISOString());
  }

  if (!allowed) return <Navigate to="/" replace />;

  return (
    <section className="mx-auto max-w-4xl space-y-4 px-4 py-6 font-sans text-zinc-100 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{recruiter ? "Job Applications" : "My Applications"}</h1>
        <div className="flex gap-2">
          {!recruiter && <Link to="/search?category=job" className="rounded-lg border border-violet-400/25 bg-violet-500/15 px-3 py-1.5 text-sm text-violet-200 hover:bg-violet-500/25">Browse jobs</Link>}
          <Button type="button" className={secondaryAction} disabled={busy} onClick={() => { setError(""); setRevision(value => value + 1); }}>Refresh</Button>
        </div>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-violet-500/10 p-3 text-sm text-violet-200">{notice}</p>}
      {!items && !error && <p role="status" className="text-sm text-zinc-400">Loading applications…</p>}
      {items?.length === 0 && <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-400">No applications yet.</p>}
      <ul className="space-y-3">
        {items?.map(item => {
          const deadline = item.acceptedAt ? new Date(item.acceptedAt).getTime() + week : undefined;
          const canSchedule = item.status === "accepted" && deadline !== undefined && deadline >= now;
          const canCancel = ["applied", "accepted", "interview_scheduled", "interviewing"].includes(item.status);
          return (
            <li key={item._id} className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{item.job_post_id?.title ?? "Job no longer listed"}</h2>
                  {item.job_post_id?.company_name && <p className="text-sm text-zinc-400">{item.job_post_id.company_name}</p>}
                </div>
                <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200">{statusLabels[item.status]}</span>
              </div>
              {item.status === "interview_scheduled" && item.interviewAt && (
                <p className="text-sm text-zinc-200">Interview <time dateTime={item.interviewAt}>{dateFormat.format(new Date(item.interviewAt))}</time></p>
              )}
              {recruiter && (
                <div className="flex flex-wrap gap-3 text-sm text-violet-300">
                  {item.candidate_id && <Link className="rounded-sm underline focus-visible:outline-2" to={`/profile/${item.candidate_id._id}`}>{item.candidate_id.name}’s profile</Link>}
                  {item.resume_id && <Link className="rounded-sm underline focus-visible:outline-2" to={`/job-applications/${item._id}/resume`} target="_blank" rel="noopener noreferrer">Open submitted resume</Link>}
                </div>
              )}
              {recruiter && (item.status === "applied" || item.status === "interviewing") && (
                <div className="flex gap-2">
                  <Button type="button" className={primaryAction} disabled={busy} onClick={() => void change(item._id, "status", "accepted")}>Accept</Button>
                  <Button type="button" className={secondaryAction} disabled={busy} onClick={() => void change(item._id, "status", "rejected")}>Reject</Button>
                </div>
              )}
              {recruiter && canSchedule && deadline !== undefined && (
                scheduleId === item._id ? (
                  <form onSubmit={event => schedule(event, item._id)} className="flex flex-wrap items-end gap-2">
                    <label className="grid gap-1 text-sm text-zinc-300">
                      Interview date and time
                      <Input name="interviewAt" type="datetime-local" required min={localInputDate(now)} max={localInputDate(deadline)} className="rounded-lg border-white/10 bg-white/5 text-zinc-100 scheme-dark" />
                    </label>
                    <Button type="submit" className={primaryAction} disabled={busy}>Confirm Schedule</Button>
                  </form>
                ) : <Button type="button" className={primaryAction} disabled={busy} onClick={() => setScheduleId(item._id)}>Schedule Interview</Button>
              )}
              {recruiter && item.status === "accepted" && deadline !== undefined && !canSchedule && <p className="text-sm text-zinc-400">The seven-day scheduling window has closed.</p>}
              {!recruiter && canCancel && (
                cancelId === item._id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm text-zinc-300">Cancel this application?</p>
                    <Button type="button" className="rounded-lg bg-red-600 px-3 text-white hover:bg-red-500" disabled={busy} onClick={() => void change(item._id, "cancel")}>Confirm Cancellation</Button>
                    <Button type="button" className={secondaryAction} disabled={busy} onClick={() => setCancelId(null)}>Keep Application</Button>
                  </div>
                ) : <Button type="button" className={secondaryAction} disabled={busy} onClick={() => setCancelId(item._id)}>Cancel Application</Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
