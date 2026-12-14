import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Check, Circle, Lightbulb, LoaderCircle, Target, TrendingUp, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "@/pages/Profile/types";
import { errorMessage } from "@/pages/Profile/utils";
import { useAuthTokenStore } from "@/store/AuthStore";

type QuestionResult = {
  question_number: number;
  question: string;
  user_answer: string;
  status: "Answered" | "Unanswered";
  score: number;
  correctness: EvaluationCriterion;
  relevance: EvaluationCriterion;
  technical_understanding: EvaluationCriterion;
  completeness: EvaluationCriterion;
  clarity?: EvaluationCriterion;
  strengths: string[];
  weaknesses: string[];
  feedback: string;
  explanation: string;
  model_answer: string;
  improvement_suggestion: string;
};

type EvaluationCriterion = {
  score: number;
  evaluation: string;
};

type InterviewReport = {
  overall_score: number;
  total_questions: number;
  answered_count: number;
  unanswered_count: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  improvement_suggestions: string[];
  question_feedback: QuestionResult[];
};

type ReportPayload = {
  interview_id: string;
  status: string;
  overall_score: number;
  report?: InterviewReport;
};

function ItemList({ title, items, icon: Icon }: {
  title: string;
  items: string[];
  icon: LucideIcon;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 text-primary" />
        <h2 className="font-semibold">{title}</h2>
      </div>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
          {items.map((item, index) => <li key={`${index}-${item}`} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />{item}</li>)}
        </ul>
      ) : <p className="mt-4 text-sm text-muted-foreground">No items were returned.</p>}
    </section>
  );
}

export default function MockInterviewResultPage() {
  const { interviewId = "" } = useParams();
  const navigate = useNavigate();
  const userId = useAuthTokenStore((state) => state.user?._id ?? "");
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(Boolean(interviewId));
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState(() => interviewId ? "" : "Interview ID is missing.");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!interviewId) {
      return;
    }

    let active = true;
    let timer: number | undefined;

    async function loadReport() {
      try {
        const { data } = await axiosCall.get<ApiEnvelope<ReportPayload>>(
          `/api/v1/mock-interviews/${encodeURIComponent(interviewId)}/report`,
        );
        if (!active) return;
        if (data.data.report) {
          setReport(data.data.report);
          setEvaluating(false);
          setLoading(false);
          return;
        }
        setEvaluating(true);
        timer = window.setTimeout(() => void loadReport(), 2000);
      } catch (failure) {
        if (!active) return;
        const status = (failure as { response?: { status?: number } })?.response?.status;
        if (status === 503) {
          setError(errorMessage(failure, "AI evaluation could not be completed."));
          setEvaluating(false);
          setLoading(false);
          return;
        }
        if (status === 202) {
          setEvaluating(true);
          timer = window.setTimeout(() => void loadReport(), 2000);
          return;
        }
        setError(errorMessage(failure, "Could not load this interview report."));
        setLoading(false);
      }
    }

    void loadReport();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [interviewId, retry]);

  function startAnotherInterview() {
    if (userId) localStorage.removeItem(`bridgein-ai-demo-interview:${userId}`);
    navigate("/ai-demo-interview", { replace: true });
  }

  if (loading && !report) {
    return (
      <main className="grid min-h-[65vh] place-items-center px-4 font-sans text-foreground">
        <section role="status" aria-live="polite" className="text-center">
          <LoaderCircle aria-hidden="true" className="mx-auto size-8 motion-safe:animate-spin text-primary" />
          <h1 className="mt-4 text-xl font-semibold">{evaluating ? "Preparing your report" : "Loading interview results"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{evaluating ? "AI is evaluating your answers." : "Retrieving your saved results."}</p>
        </section>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-12 font-sans text-foreground sm:px-6">
        <section role="alert" className="rounded-xl border border-destructive/30 bg-card p-6">
          <AlertCircle aria-hidden="true" className="size-6 text-destructive" />
          <h1 className="mt-3 text-xl font-semibold">Results unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error || "No report was returned for this interview."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={() => { setLoading(true); setEvaluating(false); setError(""); setReport(null); setRetry((value) => value + 1); }} className="h-11 rounded-lg px-4">Try again</Button>
            <Button type="button" onClick={startAnotherInterview} className="h-11 rounded-lg px-4">Start another interview<ArrowRight aria-hidden="true" /></Button>
          </div>
        </section>
      </main>
    );
  }

  const score = Math.max(0, Math.min(100, report.overall_score));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
        <div>
          <Badge variant="secondary" className="h-7 gap-1.5 border border-border px-2.5">
            <Target aria-hidden="true" className="size-3.5" />AI Demo Interview
          </Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Interview results</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your performance report and question-by-question feedback.</p>
        </div>
        <Button type="button" variant="outline" onClick={startAnotherInterview} className="h-11 rounded-lg px-4">
          Practice another role<ArrowRight aria-hidden="true" />
        </Button>
      </header>

      <section aria-label="Interview overview" className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Overall score</p>
              <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums">{report.overall_score}<span className="text-xl text-muted-foreground"> / 100</span></p>
            </div>
            <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary"><TrendingUp aria-hidden="true" className="size-6" /></span>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Overall interview score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${score}%` }} />
          </div>
          <h2 className="mt-6 text-lg font-semibold">Performance summary</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{report.summary}</p>
        </article>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <MetricCard label="Answered" value={report.answered_count} total={report.total_questions} icon={Check} />
          <MetricCard label="Unanswered" value={report.unanswered_count} total={report.total_questions} icon={Circle} />
        </div>
      </section>

      <section aria-label="Performance insights" className="mt-4 grid gap-4 md:grid-cols-3">
        <ItemList title="Strengths" items={report.strengths} icon={Check} />
        <ItemList title="Weaknesses" items={report.weaknesses} icon={Target} />
        <ItemList title="Improvement suggestions" items={report.improvement_suggestions} icon={Lightbulb} />
      </section>

      <section aria-labelledby="question-feedback-title" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="question-feedback-title" className="text-2xl font-semibold tracking-tight">Question-by-question feedback</h2>
            <p className="mt-1 text-sm text-muted-foreground">Review your responses alongside AI feedback and model answers.</p>
          </div>
          <Badge variant="outline">{report.question_feedback.length} questions</Badge>
        </div>

        <div className="mt-4 space-y-4">
          {[...report.question_feedback]
            .sort((left, right) => left.question_number - right.question_number)
            .map((item) => (
            <QuestionResultCard key={item.question_number} result={item} />
          ))}
        </div>
      </section>
    </main>
  );
}

function MetricCard({ label, value, total, icon: Icon }: {
  label: string;
  value: number;
  total: number;
  icon: LucideIcon;
}) {
  return (
    <article className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon aria-hidden="true" className="size-5" /></span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-xl font-semibold tabular-nums">{value}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {total}</span></p>
      </div>
    </article>
  );
}

function QuestionResultCard({ result }: { result: QuestionResult }) {
  const answered = result.status === "Answered";
  const score = answered ? result.score : 0;
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold tabular-nums">{result.question_number}</span>
          <h3 className="min-w-0 text-base leading-relaxed font-semibold">{result.question}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={answered ? "secondary" : "outline"}>{result.status}</Badge>
          <Badge variant={answered ? "default" : "outline"}>{score} / 100</Badge>
        </div>
      </header>

      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2">
        {answered ? (
          <>
            <ContentBlock title="Your answer" className="lg:col-span-2">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.user_answer}</p>
            </ContentBlock>
            <ContentBlock title="AI feedback">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.feedback}</p>
            </ContentBlock>
            <ContentBlock title="Evaluation criteria" className="lg:col-span-2">
              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <CriterionResult label="Correctness" criterion={result.correctness} />
                <CriterionResult label="Relevance" criterion={result.relevance} />
                <CriterionResult label="Technical understanding" criterion={result.technical_understanding} />
                <CriterionResult label="Completeness" criterion={result.completeness} />
                {result.clarity && <CriterionResult label="Clarity" criterion={result.clarity} />}
              </dl>
            </ContentBlock>
            <ItemList title="Question strengths" items={result.strengths} icon={Check} />
            <ItemList title="Question weaknesses" items={result.weaknesses} icon={Target} />
            <ContentBlock title="Model answer">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.model_answer}</p>
            </ContentBlock>
            <ContentBlock title="Improvement suggestion" className="lg:col-span-2">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.improvement_suggestion}</p>
            </ContentBlock>
          </>
        ) : (
          <>
            <ContentBlock title="Model answer">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.model_answer}</p>
            </ContentBlock>
            <ContentBlock title="Explanation">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.explanation}</p>
            </ContentBlock>
            <ContentBlock title="Learning suggestion" className="lg:col-span-2">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.improvement_suggestion}</p>
            </ContentBlock>
          </>
        )}
      </div>
    </article>
  );
}

function CriterionResult({ label, criterion }: {
  label: string;
  criterion: EvaluationCriterion;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-background p-3">
      <dt className="flex items-baseline justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">{criterion.score} / 100</span>
      </dt>
      <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{criterion.evaluation}</dd>
    </div>
  );
}

function ContentBlock({ title, children, className = "" }: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-lg border border-border bg-muted/40 p-4 ${className}`}>
      <h4 className="text-sm font-semibold">{title}</h4>
      <div className="mt-2">{children}</div>
    </section>
  );
}
