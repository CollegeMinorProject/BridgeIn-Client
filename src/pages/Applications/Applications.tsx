import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, ClipboardList, FileText, RefreshCw, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { riseVariants } from "@/lib/motion";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import { statusLabels, type Application } from "./applicationTypes";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const week = 7 * 24 * 60 * 60 * 1000;
const endpoint = "/api/applications";

function localInputDate(value: number) {
  const date = new Date(value);
  return new Date(value - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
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

  const actionClass = "min-h-11 touch-manipulation rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
  const linkClass = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  return (
    <section aria-labelledby="job-applications-title" className="mx-auto max-w-4xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-9 lg:px-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
        <div>
          <h1 id="job-applications-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">{recruiter ? "Job Applications" : "My Applications"}</h1>
          {items && (!error || items.length > 0) && (
            <p className="mt-1 text-sm text-muted-foreground">
              {items.length} {items.length === 1 ? "application" : "applications"}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {!recruiter && (
            <Button nativeButton={false} className={actionClass} render={<Link to="/search?category=job" />}>
              Browse Jobs
            </Button>
          )}
          <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={refreshApplications}>
            <RefreshCw aria-hidden="true" data-icon="inline-start" /> Refresh
          </Button>
        </div>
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
        <motion.ul initial={reducedMotion || selectedExists ? false : "hidden"} animate="visible" variants={riseVariants} className="grid gap-3">
          {items.map(item => {
            const deadline = item.acceptedAt ? new Date(item.acceptedAt).getTime() + week : undefined;
            const canSchedule = item.status === "accepted" && deadline !== undefined && deadline >= now;
            const canDecide = item.status === "applied" || item.status === "interviewing";
            const canDecideInterview = item.status === "interview_scheduled" && Boolean(item.interviewAt)
              && new Date(item.interviewAt ?? "").getTime() <= now;
            const selected = selectedId === item._id;
            const canCancel = !recruiter && (canDecide || item.status === "accepted" || item.status === "interview_scheduled");
            const jobTitle = item.job_post_id?.title ?? "Job no longer listed";
            return (
              <li key={item._id} id={recruiter ? undefined : `application-${item._id}`} tabIndex={selected ? -1 : undefined}
                className={cn("min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", selected && "border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}>
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <h2 className="font-semibold sm:text-lg">{recruiter ? item.candidate_id?.name || "Candidate unavailable" : jobTitle}</h2>
                    {(recruiter || item.job_post_id?.company_name) && (
                      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                        {recruiter && <span>{jobTitle}</span>}
                        {item.job_post_id?.company_name && <span className="text-muted-foreground">{item.job_post_id.company_name}</span>}
                      </p>
                    )}
                  </div>
                  <Badge variant={canDecide ? "secondary" : item.status === "interview_scheduled" ? "default" : "outline"} className="max-w-full rounded-full whitespace-normal">
                    {statusLabels[item.status]}
                  </Badge>
                </div>

                {recruiter && (item.candidate_id || item.resume_id) && (
                  <div className="mt-2 flex flex-wrap gap-x-5">
                    {item.candidate_id && (
                      <Link className={linkClass} to={`/profile/${item.candidate_id._id}`} aria-label={`Candidate profile for ${item.candidate_id.name}`}>
                        <UserRound aria-hidden="true" className="size-4 shrink-0" /> Candidate profile
                      </Link>
                    )}
                    {item.resume_id && (
                      <Link className={linkClass} to={`/job-applications/${item._id}/resume`} target="_blank" rel="noopener noreferrer">
                        <FileText aria-hidden="true" className="size-4 shrink-0" /> Submitted resume
                        <span className="sr-only">{item.candidate_id?.name ? ` for ${item.candidate_id.name}` : ""} (opens in a new tab)</span>
                      </Link>
                    )}
                  </div>
                )}

                {item.status === "interview_scheduled" && item.interviewAt && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2 text-sm">
                    <p className="flex items-start gap-2">
                      <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span>Interview <time dateTime={item.interviewAt}>{dateFormat.format(new Date(item.interviewAt))}</time></span>
                    </p>
                    {new Date(item.interviewAt).getTime() <= now ? (
                      <Button nativeButton={false} className={actionClass} render={<Link to={`/Interview/${encodeURIComponent(item._id)}`} />}>
                        Join Interview
                      </Button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="button" className={actionClass} disabled>Join Interview</Button>
                        <span className="text-muted-foreground">Available at the scheduled time</span>
                      </div>
                    )}
                  </div>
                )}

                {recruiter && (canDecide || canDecideInterview) && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button type="button" className={actionClass} disabled={busy} onClick={() => void change(item._id, "status", canDecideInterview ? "hired" : "accepted")}>
                      {canDecideInterview ? "Accept Candidate" : "Accept"}
                    </Button>
                    <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={() => void change(item._id, "status", "rejected")}>
                      {canDecideInterview ? "Reject Candidate" : "Reject"}
                    </Button>
                    {canDecideInterview && <p className="basis-full text-sm text-muted-foreground">Recording a decision closes the interview room.</p>}
                  </div>
                )}
                {recruiter && canSchedule && deadline !== undefined && (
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
                {recruiter && item.status === "accepted" && deadline !== undefined && !canSchedule && (
                  <p className="mt-3 text-sm text-muted-foreground">The seven-day scheduling window has closed.</p>
                )}
                {canCancel && (
                  <div className="mt-3 border-t border-border pt-3">
                    {cancelId === item._id ? (
                      <div className="grid gap-2">
                        <p className="text-sm font-medium">Cancel this application?</p>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={() => setCancelId(null)}>Keep Application</Button>
                          <Button type="button" variant="destructive" className={cn("bridgein-theme", actionClass)} disabled={busy}
                            onClick={() => void change(item._id, "cancel")}>Confirm Cancellation</Button>
                        </div>
                      </div>
                    ) : (
                      <Button type="button" variant="outline" className={actionClass} disabled={busy} onClick={() => setCancelId(item._id)}>Cancel Application</Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </motion.ul>
      )}
    </section>
  );
}
