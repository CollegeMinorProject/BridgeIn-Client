import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Circle,
  Clock3,
  LoaderCircle,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "@/pages/Profile/types";
import { errorMessage } from "@/pages/Profile/utils";

export type MockInterviewStatus = "in_progress" | "evaluating" | "evaluation_failed" | "completed";

export type InterviewQuestion = {
  id: string;
  question_number: number;
  question: string;
  answer: string;
  answered: boolean;
  is_adaptive_follow_up?: boolean;
};

export type MockInterviewSessionData = {
  interview_id: string;
  status: MockInterviewStatus;
  startedAt: string;
  deadline: string;
  submittedAt: string | null;
  questions: InterviewQuestion[];
};

type ReportResponse = {
  interview_id: string;
  status: MockInterviewStatus;
  submittedAt?: string | null;
  report?: object;
};

type Props = {
  session: MockInterviewSessionData;
  onStatusChange: (status: MockInterviewStatus, submittedAt?: string | null) => void;
  onStartAnother: () => void;
};

type SaveState = "saved" | "unsaved" | "saving" | "error";

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function MockInterviewSession({ session, onStatusChange, onStartAnother }: Props) {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState(session.questions);
  const initialAnswers = Object.fromEntries(
    questions.map((question) => [question.id, question.answer ?? ""]),
  );
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>(
    Object.fromEntries(questions.map((question) => [question.id, "saved"])),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [now, setNow] = useState(() => new Date(session.startedAt).getTime());
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [evaluationError, setEvaluationError] = useState("");
  const answersRef = useRef(answers);
  const persistedAnswers = useRef(new Map(Object.entries(initialAnswers)));
  const saveTimers = useRef(new Map<string, number>());
  const saveChains = useRef(new Map<string, Promise<void>>());
  const saveTargets = useRef(new Map<string, string>());
  const submittingRef = useRef(false);
  const submitInterviewRef = useRef<((automatic?: boolean) => Promise<void>) | null>(null);
  const retryTimer = useRef<number | null>(null);

  const remainingMs = Math.max(0, new Date(session.deadline).getTime() - now);
  const currentQuestion = questions[activeIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] ?? "" : "";
  const isActive = session.status === "in_progress";

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const saveQuestion = useCallback((questionId: string, answer: string) => {
    const existing = saveChains.current.get(questionId);
    if (existing && saveTargets.current.get(questionId) === answer) return existing;
    if (!existing && persistedAnswers.current.get(questionId) === answer) {
      return Promise.resolve();
    }

    setSaveStates((current) => ({ ...current, [questionId]: "saving" }));
    const previous = existing ?? Promise.resolve();
    const request = previous
      .catch(() => undefined)
      .then(async () => {
        if (persistedAnswers.current.get(questionId) === answer) return;
        await axiosCall.patch(
          `/api/v1/mock-interviews/${encodeURIComponent(session.interview_id)}/questions/${encodeURIComponent(questionId)}/answer`,
          { answer },
        );
        persistedAnswers.current.set(questionId, answer);
        if (answersRef.current[questionId] === answer) {
          setSaveStates((current) => ({ ...current, [questionId]: "saved" }));
        }
      })
      .catch((failure) => {
        if (answersRef.current[questionId] === answer) {
          setSaveStates((current) => ({ ...current, [questionId]: "error" }));
        }
        throw failure;
      });

    saveChains.current.set(questionId, request);
    saveTargets.current.set(questionId, answer);
    void request.then(
      () => {
        if (saveChains.current.get(questionId) === request) {
          saveChains.current.delete(questionId);
          saveTargets.current.delete(questionId);
        }
      },
      () => {
        if (saveChains.current.get(questionId) === request) {
          saveChains.current.delete(questionId);
          saveTargets.current.delete(questionId);
        }
      },
    );
    return request;
  }, [session.interview_id]);

  const flushQuestion = useCallback((questionId: string) => {
    const timer = saveTimers.current.get(questionId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      saveTimers.current.delete(questionId);
    }
    const answer = answersRef.current[questionId] ?? "";
    return saveQuestion(questionId, answer);
  }, [saveQuestion]);

  const flushAllAnswers = useCallback(async () => {
    await Promise.all(questions.map((question) => flushQuestion(question.id)));
  }, [flushQuestion, questions]);

  const submitInterview = useCallback(async (automatic = false) => {
    if (submittingRef.current || session.status !== "in_progress") return;
    submittingRef.current = true;
    setSubmitting(true);
    setActionError("");

    if (automatic) {
      // Flush answers whose debounce timers have not fired yet. The API still
      // enforces the deadline and rejects late writes; previously these timers
      // were discarded, which could drop an answer already typed in the UI.
      try {
        await flushAllAnswers();
      } catch {
        // The deadline may have passed while flushing. Finalization must still
        // proceed; any answer accepted before the deadline remains persisted.
      }
    } else {
      try {
        await flushAllAnswers();
      } catch (failure) {
        const message = errorMessage(failure, "An answer could not be saved.");
        const deadlinePassed = message.toLowerCase().includes("deadline has passed");
        if (!deadlinePassed) {
          setActionError(`${message} Submit again after the answer is saved.`);
          submittingRef.current = false;
          setSubmitting(false);
          return;
        }
      }
    }

    try {
      const { data } = await axiosCall.post<ApiEnvelope<{
        interview_id: string;
        status: MockInterviewStatus;
        submittedAt: string | null;
      }>>(`/api/v1/mock-interviews/${encodeURIComponent(session.interview_id)}/submit`);
      if (retryTimer.current !== null) window.clearTimeout(retryTimer.current);
      onStatusChange(data.data.status, data.data.submittedAt);
    } catch (failure) {
      setActionError(errorMessage(failure, "Submission could not be confirmed. Retrying shortly."));
      submittingRef.current = false;
      setSubmitting(false);
      if (automatic) {
        retryTimer.current = window.setTimeout(() => {
          void submitInterviewRef.current?.(true);
        }, 2000);
      }
    }
  }, [flushAllAnswers, onStatusChange, session.interview_id, session.status]);

  useEffect(() => {
    submitInterviewRef.current = submitInterview;
  }, [submitInterview]);

  useEffect(() => {
    if (!isActive || remainingMs !== 0) return;
    const timer = window.setTimeout(() => void submitInterview(true), 0);
    return () => window.clearTimeout(timer);
  }, [isActive, remainingMs, submitInterview]);

  useEffect(() => () => {
    for (const timer of saveTimers.current.values()) window.clearTimeout(timer);
    if (retryTimer.current !== null) window.clearTimeout(retryTimer.current);
  }, []);

  useEffect(() => {
    if (session.status !== "evaluating" && session.status !== "completed") return;
    let active = true;
    let timer: number | undefined;

    async function loadReport() {
      try {
        const { data } = await axiosCall.get<ApiEnvelope<ReportResponse>>(
          `/api/v1/mock-interviews/${encodeURIComponent(session.interview_id)}/report`,
        );
        if (!active) return;
        if (data.data.report) {
          onStatusChange("completed", data.data.submittedAt);
          navigate(`/ai-demo-interview/${encodeURIComponent(session.interview_id)}/result`, { replace: true });
          return;
        }
        timer = window.setTimeout(() => void loadReport(), 2000);
      } catch (failure) {
        if (!active) return;
        const status = (failure as { response?: { status?: number } })?.response?.status;
        if (status === 503) {
          setEvaluationError(errorMessage(failure, "AI evaluation could not be completed."));
          onStatusChange("evaluation_failed", session.submittedAt);
          return;
        }
        timer = window.setTimeout(() => void loadReport(), 3000);
      }
    }

    void loadReport();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [navigate, onStatusChange, session.interview_id, session.status, session.submittedAt]);

  function updateAnswer(value: string) {
    if (!currentQuestion || !isActive) return;
    const questionId = currentQuestion.id;
    const next = { ...answersRef.current, [questionId]: value };
    answersRef.current = next;
    setAnswers(next);
    setSaveStates((current) => ({ ...current, [questionId]: "unsaved" }));

    const existingTimer = saveTimers.current.get(questionId);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const timer = window.setTimeout(() => {
      saveTimers.current.delete(questionId);
      void saveQuestion(questionId, value).catch(() => undefined);
    }, 450);
    saveTimers.current.set(questionId, timer);
  }

  async function navigateTo(index: number) {
    if (!isActive || index < 0 || index >= questions.length) return;
    setActionError("");
    try {
      await flushQuestion(currentQuestion.id);
      if (
        index === activeIndex + 1 &&
        (answersRef.current[currentQuestion.id] ?? "").trim().length > 0
      ) {
        try {
          const { data } = await axiosCall.post<ApiEnvelope<{
            action: "continue" | "ask_follow_up";
            next_question: InterviewQuestion | null;
          }>>(
            `/api/v1/mock-interviews/${encodeURIComponent(session.interview_id)}/questions/${encodeURIComponent(currentQuestion.id)}/advance`,
          );
          const adaptedQuestion = data.data.next_question;
          if (data.data.action === "ask_follow_up" && adaptedQuestion) {
            setQuestions((current) => current.map((question) =>
              question.id === adaptedQuestion.id ? adaptedQuestion : question,
            ));
          }
        } catch {
          // Adaptive follow-ups are optional. Keep the planned question if AI is unavailable.
        }
      }
      setActiveIndex(index);
    } catch (failure) {
      setActionError(errorMessage(failure, "Could not save this answer. Try again before moving on."));
    }
  }

  if (session.status === "evaluation_failed") {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-12 font-sans text-foreground sm:px-6">
        <section role="alert" className="rounded-xl border border-destructive/30 bg-card p-6">
          <h1 className="text-xl font-semibold">Interview submitted</h1>
          <p className="mt-2 text-sm text-destructive">{evaluationError || "AI evaluation could not be completed."}</p>
          <Button type="button" variant="outline" onClick={onStartAnother} className="mt-5 h-11 rounded-lg px-4">Start another interview</Button>
        </section>
      </main>
    );
  }

  if (session.status === "evaluating") {
    return (
      <main className="mx-auto grid min-h-[60vh] w-full max-w-3xl place-items-center px-4 py-10 font-sans text-foreground sm:px-6">
        <section role="status" aria-live="polite" className="w-full rounded-xl border border-border bg-card p-8 text-center">
          <LoaderCircle aria-hidden="true" className="mx-auto size-8 motion-safe:animate-spin text-primary" />
          <h1 className="mt-4 text-2xl font-semibold">Interview submitted</h1>
          <p className="mt-2 text-sm text-muted-foreground">AI is evaluating your answers and preparing your report.</p>
          {session.submittedAt && <p className="mt-3 text-xs text-muted-foreground">Submitted {new Date(session.submittedAt).toLocaleTimeString()}</p>}
          {evaluationError && <p role="alert" className="mt-4 text-sm text-destructive">{evaluationError}</p>}
        </section>
      </main>
    );
  }

  if (!currentQuestion) return null;
  const answeredCount = questions.filter((question) => (answers[question.id] ?? "").trim().length > 0).length;
  const status = saveStates[currentQuestion.id] ?? "saved";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 font-sans text-foreground sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <Badge variant="secondary" className="h-6 border border-border px-2">AI Demo Interview</Badge>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Question {activeIndex + 1} of {questions.length}</h1>
        </div>
        <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 tabular-nums ${remainingMs <= 60_000 ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-border bg-card text-foreground"}`} aria-label={`Time remaining ${formatRemaining(remainingMs)}`}>
          <Clock3 aria-hidden="true" className="size-4" />
          <span className="font-mono text-lg font-semibold">{formatRemaining(remainingMs)}</span>
          <span className="text-xs text-muted-foreground">remaining</span>
        </div>
      </header>

      {actionError && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{actionError}</p>}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <section aria-labelledby="question-title" className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-muted-foreground">Question {currentQuestion.question_number}</p>
            {currentQuestion.is_adaptive_follow_up && <Badge variant="outline">AI follow-up</Badge>}
            <p className={`text-xs ${status === "error" ? "text-destructive" : "text-muted-foreground"}`} aria-live="polite">
              {status === "saving" ? "Saving answer…" : status === "saved" ? "Answer saved" : status === "error" ? "Could not save answer" : "Unsaved changes"}
            </p>
          </div>
          <h2 id="question-title" className="mt-4 text-xl leading-relaxed font-semibold sm:text-2xl">{currentQuestion.question}</h2>
          <label htmlFor="interview-answer" className="mt-7 block text-sm font-medium">Your answer</label>
          <textarea
            id="interview-answer"
            value={currentAnswer}
            onChange={(event) => updateAnswer(event.target.value)}
            onBlur={() => void flushQuestion(currentQuestion.id).catch((failure) => {
              setActionError(errorMessage(failure, "Could not save this answer."));
            })}
            disabled={!isActive || submitting}
            maxLength={10_000}
            rows={9}
            placeholder="Type your answer here…"
            className="mt-2 w-full resize-y rounded-lg border border-input bg-background px-3 py-3 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Answers save automatically; the AI may ask a follow-up when you go next.</span>
            <span className="tabular-nums">{currentAnswer.length.toLocaleString()} / 10,000</span>
          </div>

          <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => void navigateTo(activeIndex - 1)} disabled={!isActive || activeIndex === 0 || submitting} className="h-11 rounded-lg px-4">
              <ArrowLeft aria-hidden="true" />Previous Question
            </Button>
            <Button type="button" variant="outline" onClick={() => void navigateTo(activeIndex + 1)} disabled={!isActive || activeIndex === questions.length - 1 || submitting} className="h-11 rounded-lg px-4">
              Next Question<ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </section>

        <aside className="h-fit rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Your questions</h2>
              <p className="mt-1 text-xs text-muted-foreground">{answeredCount} of {questions.length} answered</p>
            </div>
            <Badge variant="outline" className="tabular-nums">{questions.length}</Badge>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2" aria-label="Question navigation">
            {questions.map((question, index) => {
              const answered = (answers[question.id] ?? "").trim().length > 0;
              const selected = index === activeIndex;
              return (
                <button
                  key={question.id}
                  type="button"
                  aria-label={`Question ${index + 1}, ${answered ? "answered" : "unanswered"}${selected ? ", current question" : ""}`}
                  aria-current={selected ? "step" : undefined}
                  onClick={() => void navigateTo(index)}
                  disabled={!isActive || submitting}
                  className={`grid aspect-square place-items-center rounded-lg border text-sm font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 ${selected ? "border-primary bg-primary text-primary-foreground" : answered ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15" : "border-border bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  {answered && !selected ? <Check aria-hidden="true" className="size-4" /> : index + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-3.5 text-primary" />Answered</span>
            <span className="inline-flex items-center gap-1.5"><Circle aria-hidden="true" className="size-3 text-muted-foreground" />Unanswered</span>
          </div>
          <Button type="button" onClick={() => void submitInterview(false)} disabled={!isActive || submitting} className="mt-5 h-11 w-full rounded-lg px-4 font-semibold">
            {submitting ? <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />Submitting…</> : <><Send aria-hidden="true" className="size-4" />Submit Interview</>}
          </Button>
          <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">The interview also submits automatically when the timer expires.</p>
        </aside>
      </div>
    </main>
  );
}
