import { Dialog } from "@base-ui/react/dialog";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { secondaryAction } from "../Applications/applicationTypes";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";

type ScreeningResult = {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  feedback: string[];
};

export default function ResumeAnalysisDialog({ jobId, resumeId, disabled }: {
  jobId: string;
  resumeId: string;
  disabled: boolean;
}) {
  const request = useRef<AbortController | null>(null);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => () => request.current?.abort(), []);

  async function analyze() {
    if (!resumeId || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setResult(null);
    setError("");
    try {
      const { data } = await axiosCall.post<ApiEnvelope<ScreeningResult>>(
        "/api/v1/resume/screen", { jobId, resumeId }, { signal: controller.signal },
      );
      if (!controller.signal.aborted) setResult(data.data);
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not analyze your resume."));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  return (
    <Dialog.Root onOpenChange={open => {
      if (open) void analyze();
      else {
        request.current?.abort();
        request.current = null;
      }
    }}>
      <Dialog.Trigger render={<Button type="button" disabled={!resumeId || disabled} variant="outline" className={secondaryAction} />}>
        <Sparkles aria-hidden="true" /> Analyze with AI
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-70 bg-foreground/40 dark:bg-background/75" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-70 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover font-sans text-popover-foreground shadow-2xl outline-none">
          <header className="border-b border-border p-4">
            <Dialog.Title className="text-lg font-semibold">AI resume analysis</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted-foreground">See how your selected resume matches this job.</Dialog.Description>
          </header>
          <div className="min-h-0 space-y-4 overflow-y-auto p-4">
            {!result && !error && <p role="status" className="text-sm text-muted-foreground">Analyzing your resume…</p>}
            {error && (
              <div className="space-y-2">
                <p role="alert" className="text-sm bridgein-theme text-error-foreground">{error}</p>
                <Button type="button" variant="outline" className={secondaryAction} onClick={() => void analyze()}>Try Again</Button>
              </div>
            )}
            {result && (
              <>
                <p className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
                  Match score <strong className="ml-2 text-xl">{result.score}/100</strong>
                </p>
                {[
                  { title: "Matched skills", items: result.matchedSkills, empty: "No matching skills identified." },
                  { title: "Missing skills", items: result.missingSkills, empty: "No missing skills identified." },
                  { title: "Suggestions", items: result.feedback, empty: "No suggestions returned." },
                ].map(({ title, items, empty }) => (
                  <section key={title} className="space-y-1">
                    <h3 className="text-sm font-semibold">{title}</h3>
                    {items.length ? (
                      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {items.map((item, index) => <li key={index}>{item}</li>)}
                      </ul>
                    ) : <p className="text-sm text-muted-foreground">{empty}</p>}
                  </section>
                ))}
              </>
            )}
          </div>
          <footer className="flex justify-end border-t border-border p-4">
            <Dialog.Close render={<Button type="button" variant="outline" className={secondaryAction} />}>Back to application</Dialog.Close>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
