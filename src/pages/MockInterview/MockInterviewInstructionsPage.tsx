import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Brain, Check, Clock3, LoaderCircle, MessageSquareText, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope, RecruiterJob } from "@/pages/Profile/types";
import { errorMessage } from "@/pages/Profile/utils";
import { useAuthTokenStore } from "@/store/AuthStore";
import MockInterviewSession, {
  type MockInterviewSessionData,
  type MockInterviewStatus,
} from "./MockInterviewSession";

type StartedInterview = {
  interview_id: string;
  job_id: string;
  startedAt: string;
  deadline: string;
  questions: Array<{
    id: string;
    questionId: string;
    question_number: number;
    question: string;
    questionText: string;
    topic: string;
    difficulty: string;
    questionType: string;
  }>;
};

const activeInterviewStorageKey = (userId: string) => `bridgein-ai-demo-interview:${userId}`;

const instructions = [
  "Answer 15 job-specific questions, shown one at a time.",
  "Type your answer for each question. You can move between questions while the interview is active.",
  "Submit manually whenever you are ready. The interview submits automatically when the timer expires.",
  "The AI interviewer may replace up to three planned questions with focused follow-ups based on your answers.",
  "After submission, AI prepares a performance report with feedback and improvement suggestions.",
];

export default function MockInterviewInstructionsPage() {
  const location = useLocation();
  const routeJobId = (location.state as { jobId?: unknown } | null)?.jobId;
  const userId = useAuthTokenStore((state) => state.user?._id ?? "");
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState(() =>
    typeof routeJobId === "string" && routeJobId.trim() ? routeJobId : "",
  );
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState("");
  const [activeInterview, setActiveInterview] = useState<MockInterviewSessionData | null>(null);

  useEffect(() => {
    if (!userId) return;
    const interviewId = localStorage.getItem(activeInterviewStorageKey(userId));
    if (!interviewId) {
      const timer = window.setTimeout(() => setRestoring(false), 0);
      return () => window.clearTimeout(timer);
    }

    const controller = new AbortController();
    void axiosCall
      .get<ApiEnvelope<MockInterviewSessionData>>(
        `/api/v1/mock-interviews/${encodeURIComponent(interviewId)}`,
        { signal: controller.signal },
      )
      .then(({ data }) => {
        if (!controller.signal.aborted) setActiveInterview(data.data);
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        const status = (failure as { response?: { status?: number } })?.response?.status;
        if (status === 404) localStorage.removeItem(activeInterviewStorageKey(userId));
        setRestoreError(errorMessage(failure, "Could not restore your interview."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setRestoring(false);
      });
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    if (restoring || activeInterview) return;
    const controller = new AbortController();
    void axiosCall
      .get<ApiEnvelope<RecruiterJob[]>>("/post/jobs", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setJobs(data.data);
        setSelectedJobId((current) => current || data.data[0]?._id || "");
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setJobsError(errorMessage(failure, "Could not load job listings."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingJobs(false);
      });
    return () => controller.abort();
  }, [activeInterview, restoring]);

  async function startInterview() {
    if (!selectedJobId || starting) return;
    setStarting(true);
    setStartError("");
    try {
      const { data } = await axiosCall.post<ApiEnvelope<StartedInterview>>(
        "/api/v1/mock-interviews",
        { jobId: selectedJobId },
      );
      const started = data.data;
      if (
        started.questions.length !== 15 ||
        started.questions.some((question, index) =>
          question.question_number !== index + 1 ||
          !question.id ||
          !(question.questionText || question.question)?.trim(),
        )
      ) {
        throw new Error("The server did not return the expected 15 questions.");
      }
      // Persist the ID immediately. If the session read is interrupted, a
      // refresh can still recover this same server-created interview.
      localStorage.setItem(activeInterviewStorageKey(userId), started.interview_id);

      // Read the canonical session record so retries/resumes include any
      // already-saved answers and the server's current status and deadline.
      const { data: sessionResponse } = await axiosCall.get<
        ApiEnvelope<MockInterviewSessionData>
      >(`/api/v1/mock-interviews/${encodeURIComponent(started.interview_id)}`);
      if (sessionResponse.data.questions.length !== 15) {
        throw new Error("The server session did not contain the expected 15 questions.");
      }
      setActiveInterview(sessionResponse.data);
    } catch (failure) {
      setStartError(errorMessage(failure, "Could not start your interview. Please try again."));
    } finally {
      setStarting(false);
    }
  }

  const updateSessionStatus = useCallback(
    (status: MockInterviewStatus, submittedAt?: string | null) => {
      setActiveInterview((current) =>
        current ? { ...current, status, submittedAt: submittedAt ?? current.submittedAt } : current,
      );
    },
    [],
  );

  function startAnotherInterview() {
    if (userId) localStorage.removeItem(activeInterviewStorageKey(userId));
    setActiveInterview(null);
    setRestoreError("");
    setStartError("");
  }

  if (restoring) {
    return (
      <main className="grid min-h-[60vh] place-items-center px-4 font-sans text-muted-foreground">
        <p role="status" className="flex items-center gap-2 text-sm"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />Restoring your interview…</p>
      </main>
    );
  }

  if (activeInterview) {
    return (
      <MockInterviewSession
        key={activeInterview.interview_id}
        session={activeInterview}
        onStatusChange={updateSessionStatus}
        onStartAnother={startAnotherInterview}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-10">
      <header className="border-b border-border pb-6">
        <Badge variant="secondary" className="h-7 gap-1.5 border border-border px-2.5 font-medium">
          <Sparkles aria-hidden="true" className="size-3.5" />
          Candidate practice
        </Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          AI Demo Interview
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Practice for a role with an AI-generated interview tailored to the job’s requirements and skills.
        </p>
      </header>

      <section aria-label="Interview overview" className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <MessageSquareText aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-lg font-semibold">15 Questions</span>
            <span className="text-sm text-muted-foreground">One at a time</span>
          </span>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <Clock3 aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-lg font-semibold">30 Minutes</span>
            <span className="text-sm text-muted-foreground">Server-timed session</span>
          </span>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <Brain aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-lg font-semibold">AI Report</span>
            <span className="text-sm text-muted-foreground">Feedback after submission</span>
          </span>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-5 space-y-4">
            {instructions.map((instruction, index) => (
              <li key={instruction} className="flex gap-3 text-sm leading-relaxed">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold tabular-nums text-foreground">
                  {index + 1}
                </span>
                <span className="pt-1 text-muted-foreground">{instruction}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-lg border border-border bg-muted/60 p-4">
            <p className="text-sm font-medium">A few things to remember</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />Your answers are saved as you work.</li>
              <li className="flex gap-2"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />Refreshing the page does not reset or extend the deadline.</li>
              <li className="flex gap-2"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />You can submit before the timer reaches zero.</li>
            </ul>
          </div>
        </article>

        <aside className="h-fit rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight">Ready to begin?</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Choose an open job to tailor your questions to its role and skills.
          </p>

          <div className="mt-5 space-y-2">
            <Label htmlFor="mock-interview-job" className="text-sm font-medium">Job listing</Label>
            <select
              id="mock-interview-job"
              value={selectedJobId}
              onChange={(event) => setSelectedJobId(event.target.value)}
              disabled={loadingJobs || jobs.length === 0 || starting}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="" disabled>Select a job</option>
              {jobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title}{job.company_name ? ` · ${job.company_name}` : ""}
                </option>
              ))}
            </select>
            {loadingJobs && (
              <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
                Loading open jobs…
              </p>
            )}
            {!loadingJobs && !jobsError && jobs.length === 0 && (
              <p className="text-xs text-muted-foreground">There are no open jobs to practice for right now.</p>
            )}
            {jobsError && <p role="alert" className="text-xs text-destructive">{jobsError}</p>}
          </div>

          {startError && (
            <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {startError}
            </p>
          )}

          {restoreError && (
            <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {restoreError}
            </p>
          )}
          <Button
            type="button"
            onClick={() => void startInterview()}
            disabled={loadingJobs || !selectedJobId || starting || Boolean(jobsError)}
            className="mt-5 h-11 w-full rounded-lg px-4 text-sm font-semibold"
          >
            {starting ? (
              <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />Starting interview…</>
            ) : (
              <>Start Interview<ArrowRight aria-hidden="true" className="size-4" /></>
            )}
          </Button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
            Starting creates your session and begins the server-managed timer.
          </p>
        </aside>
      </section>
    </main>
  );
}
