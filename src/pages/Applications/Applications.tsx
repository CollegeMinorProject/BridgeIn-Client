import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, ClipboardList, FileText, RefreshCw, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { riseVariants } from "@/lib/motion";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import { secondaryAction, statusLabels, type Application } from "./applicationTypes";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const week = 7 * 24 * 60 * 60 * 1000;
const endpoint = "/api/applications";

function localInputDate(value: number) {
  const date = new Date(value);
  return new Date(value - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function JoinInterviewButton({ id, scheduledAt }: { id: string; scheduledAt: string }) {
  const navigate = useNavigate();

  return (
    <Button type="button" className="min-h-11" onClick={() => {
      if (Date.now() >= Date.parse(scheduledAt)) {
        navigate(`/Interview/${id}`);
      } else {
        toast.info("You can join at the scheduled start time.");
      }
    }}>
      Join interview
    </Button>
  );
}

export default function Applications({ recruiter = false }: { recruiter?: boolean }) {
  const reducedMotion = useReducedMotion();
  const [params] = useSearchParams();
  const selectedId = recruiter ? null : params.get("application");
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
  const selectedExists = items?.some(item => item._id === selectedId) ?? false;

  useEffect(() => {
    if (!selectedId || !selectedExists) return;
    document.getElementById(`application-${selectedId}`)?.focus();
  }, [selectedId, selectedExists]);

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

  function refreshApplications() {
    setError("");
    setRevision(value => value + 1);
  }

  if (!allowed) return <Navigate to="/" replace />;

  if (recruiter) {
    const actionClass = "min-h-11 touch-manipulation rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
    const linkClass = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

    return (
      <section aria-labelledby="job-applications-title" className="mx-auto max-w-4xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-9 lg:px-8">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
          <div>
            <h1 id="job-applications-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Job Applications</h1>
            {items && (!error || items.length > 0) && (
              <p className="mt-1 text-sm text-muted-foreground">
                {items.length} {items.length === 1 ? "application" : "applications"}
              </p>
            )}
          </div>
          <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={refreshApplications}>
            <RefreshCw aria-hidden="true" data-icon="inline-start" /> Refresh
          </Button>
        </header>

        {error && <p role="alert" className="bridgein-theme mb-4 rounded-lg bg-error px-4 py-3 text-sm text-error-foreground wrap-anywhere">{error}</p>}
        {notice && !error && <p role="status" className="bridgein-theme mb-4 rounded-lg bg-success px-4 py-3 text-sm text-success-foreground">{notice}</p>}
        {!items && !error && (
          <div role="status" className="grid gap-3">
            <span className="sr-only">Loading applications…</span>
            {[0, 1, 2].map(row => (
              <div key={row} aria-hidden="true" className="grid gap-3 rounded-xl border border-border bg-card p-4 motion-safe:animate-pulse sm:p-5">
                <div className="h-5 w-2/5 max-w-52 rounded bg-muted" />
                <div className="h-4 w-3/5 max-w-72 rounded bg-muted" />
                <div className="h-9 w-28 rounded-lg bg-muted" />
              </div>
            ))}
          </div>
        )}
        {items?.length === 0 && !error && (
          <div className="grid justify-items-center gap-3 rounded-xl border border-border bg-card px-5 py-12 text-center sm:py-16">
            <span className="grid size-11 place-items-center rounded-lg bg-secondary text-secondary-foreground">
              <ClipboardList aria-hidden="true" className="size-5" />
            </span>
            <p className="text-sm text-muted-foreground">No applications yet.</p>
          </div>
        )}
        {!!items?.length && (
          <motion.ul initial={reducedMotion ? false : "hidden"} animate="visible" variants={riseVariants} className="grid gap-3">
            {items.map(item => {
              const deadline = item.acceptedAt ? new Date(item.acceptedAt).getTime() + week : undefined;
              const canSchedule = item.status === "accepted" && deadline !== undefined && deadline >= now;
              const canDecide = item.status === "applied" || item.status === "interviewing";
              return (
                <li key={item._id} className="min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <h2 className="font-semibold sm:text-lg">{item.candidate_id?.name || "Candidate unavailable"}</h2>
                      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                        <span>{item.job_post_id?.title ?? "Job no longer listed"}</span>
                        {item.job_post_id?.company_name && <span className="text-muted-foreground">{item.job_post_id.company_name}</span>}
                      </p>
                    </div>
                    <Badge variant={canDecide ? "secondary" : item.status === "interview_scheduled" ? "default" : "outline"} className="max-w-full rounded-full whitespace-normal">
                      {statusLabels[item.status]}
                    </Badge>
                  </div>

                  {(item.candidate_id || item.resume_id) && (
                    <div className="mt-2 flex flex-wrap gap-x-5">
                      {item.candidate_id && (
                        <Link className={linkClass} to={`/profile/${item.candidate_id._id}`} aria-label={`Candidate profile for ${item.candidate_id.name}`}>
                          <UserRound aria-hidden="true" className="size-4 shrink-0" /> Candidate profile
                        </Link>
                      )}
                      {item.resume_id && (
                        <Link className={linkClass} to={`/job-applications/${item._id}/resume`} target="_blank" rel="noopener noreferrer">
                          <FileText aria-hidden="true" className="size-4 shrink-0" /> Submitted résumé
                          <span className="sr-only">{item.candidate_id?.name ? ` for ${item.candidate_id.name}` : ""} (opens in a new tab)</span>
                        </Link>
                      )}
                    </div>
                  )}

                  {item.status === "interview_scheduled" && item.interviewAt && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                      <p className="flex items-start gap-2">
                        <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        <span>Interview <time dateTime={item.interviewAt}>{dateFormat.format(new Date(item.interviewAt))}</time></span>
                      </p>
                      <JoinInterviewButton id={item._id} scheduledAt={item.interviewAt} />
                    </div>
                  )}

                  {canDecide && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                      <Button type="button" className={actionClass} disabled={busy} onClick={() => void change(item._id, "status", "accepted")}>Accept</Button>
                      <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={() => void change(item._id, "status", "rejected")}>Reject</Button>
                    </div>
                  )}
                  {canSchedule && deadline !== undefined && (
                    <div className="mt-3 border-t border-border pt-3">
                      {scheduleId === item._id ? (
                        <form onSubmit={event => schedule(event, item._id)} className="flex flex-wrap items-end gap-3">
                          <label className="grid min-w-0 max-w-full gap-1.5 text-sm font-medium">
                            Interview date and time
                            <Input name="interviewAt" type="datetime-local" required min={localInputDate(now)} max={localInputDate(deadline)}
                              className="h-11 min-w-0 rounded-lg bg-background text-base sm:text-sm" />
                          </label>
                          <Button type="submit" className={actionClass} disabled={busy}>Confirm Schedule</Button>
                        </form>
                      ) : (
                        <Button type="button" className={actionClass} disabled={busy} onClick={() => setScheduleId(item._id)}>
                          <CalendarDays aria-hidden="true" data-icon="inline-start" /> Schedule Interview
                        </Button>
                      )}
                    </div>
                  )}
                  {item.status === "accepted" && deadline !== undefined && !canSchedule && (
                    <p className="mt-3 text-sm text-muted-foreground">The seven-day scheduling window has closed.</p>
                  )}
                </li>
              );
            })}
          </motion.ul>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-4 px-4 py-6 font-sans text-zinc-100 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My Applications</h1>
        <div className="flex gap-2">
          <Link to="/search?category=job" className="rounded-lg border border-violet-400/25 bg-violet-500/15 px-3 py-1.5 text-sm text-violet-200 hover:bg-violet-500/25">Browse jobs</Link>
          <Button type="button" className={secondaryAction} disabled={busy} onClick={refreshApplications}>Refresh</Button>
        </div>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-violet-500/10 p-3 text-sm text-violet-200">{notice}</p>}
      {!items && !error && <p role="status" className="text-sm text-zinc-400">Loading applications…</p>}
      {items?.length === 0 && <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-400">No applications yet.</p>}
      <ul className="space-y-3">
        {items?.map(item => {
          const canCancel = ["applied", "accepted", "interview_scheduled", "interviewing"].includes(item.status);
          return (
            <li key={item._id} id={`application-${item._id}`} tabIndex={selectedId === item._id ? -1 : undefined}
              className={`space-y-3 rounded-xl border bg-white/5 p-4 ${selectedId === item._id ? "border-ring" : "border-white/10"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{item.job_post_id?.title ?? "Job no longer listed"}</h2>
                  {item.job_post_id?.company_name && <p className="text-sm text-zinc-400">{item.job_post_id.company_name}</p>}
                </div>
                <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200">{statusLabels[item.status]}</span>
              </div>
              {item.status === "interview_scheduled" && item.interviewAt && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-zinc-200">Interview <time dateTime={item.interviewAt}>{dateFormat.format(new Date(item.interviewAt))}</time></p>
                  <JoinInterviewButton id={item._id} scheduledAt={item.interviewAt} />
                </div>
              )}
              {canCancel && (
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
