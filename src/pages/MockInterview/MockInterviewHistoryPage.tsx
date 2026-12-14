import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Brain, CalendarClock, CircleAlert, History, LoaderCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { errorMessage } from "@/pages/Profile/utils";
import { useAuthTokenStore } from "@/store/AuthStore";

type InterviewHistoryItem = {
  interview_id: string;
  target_role: string;
  status: "in_progress" | "evaluating" | "evaluation_failed" | "completed";
  startedAt: string;
  submittedAt: string | null;
  overall_score: number | null;
  question_count: number;
  answered_count: number;
};

type ApiEnvelope<T> = { data: T; message?: string };

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const statusLabel: Record<InterviewHistoryItem["status"], string> = {
  in_progress: "In progress",
  evaluating: "Evaluation in progress",
  evaluation_failed: "Evaluation unavailable",
  completed: "Completed",
};

export default function MockInterviewHistoryPage() {
  const navigate = useNavigate();
  const userId = useAuthTokenStore((state) => state.user?._id ?? "");
  const [interviews, setInterviews] = useState<InterviewHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall
      .get<ApiEnvelope<InterviewHistoryItem[]>>("/api/v1/mock-interviews", {
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setInterviews(data.data);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(failure, "Could not load your interview history."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  function openInterview(interview: InterviewHistoryItem) {
    if (interview.status === "in_progress") {
      if (userId) {
        localStorage.setItem(`bridgein-ai-demo-interview:${userId}`, interview.interview_id);
      }
      navigate("/ai-demo-interview");
      return;
    }
    navigate(`/ai-demo-interview/${encodeURIComponent(interview.interview_id)}/result`);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <Badge variant="secondary" className="h-7 gap-1.5 border border-border px-2.5">
            <History aria-hidden="true" className="size-3.5" />Candidate practice
          </Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Interview history</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Review previous sessions, resume interviews in progress, and reopen your reports.
          </p>
        </div>
        <Button render={<Link to="/ai-demo-interview" />} className="h-11 rounded-lg px-4">
          Start an interview<ArrowRight aria-hidden="true" />
        </Button>
      </header>

      {loading ? (
        <div role="status" className="grid min-h-64 place-items-center text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />Loading interview history…</span>
        </div>
      ) : error ? (
        <section role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-card p-5">
          <CircleAlert aria-hidden="true" className="size-5 text-destructive" />
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        </section>
      ) : interviews.length === 0 ? (
        <section className="mt-6 rounded-xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <Brain aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">No interviews yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Your practice sessions and reports will be saved here automatically.</p>
          <Button render={<Link to="/ai-demo-interview" />} className="mt-5 h-11 rounded-lg px-4">
            Start your first interview<ArrowRight aria-hidden="true" />
          </Button>
        </section>
      ) : (
        <section aria-label="Saved interviews" className="mt-6 space-y-3">
          {interviews.map((interview) => (
            <article key={interview.interview_id} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                  <Brain aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold">{interview.target_role}</h2>
                    <Badge variant={interview.status === "completed" ? "default" : "secondary"}>
                      {statusLabel[interview.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><CalendarClock aria-hidden="true" className="size-3.5" /><time dateTime={interview.startedAt}>{dateFormat.format(new Date(interview.startedAt))}</time></span>
                    <span>{interview.answered_count}/{interview.question_count} answered</span>
                    {interview.status === "completed" && interview.overall_score !== null && (
                      <span className="font-medium text-foreground">Score {interview.overall_score}/100</span>
                    )}
                  </p>
                </div>
              </div>
              <Button type="button" variant="outline" className="h-10 shrink-0 rounded-lg px-4" onClick={() => openInterview(interview)}>
                {interview.status === "in_progress" ? "Resume interview" : interview.status === "completed" ? "View report" : "Check status"}
                <ArrowRight aria-hidden="true" />
              </Button>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
