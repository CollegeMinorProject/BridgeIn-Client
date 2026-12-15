import { Dialog } from "@base-ui/react/dialog";
import { FileText } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { primaryAction, secondaryAction } from "../Applications/applicationTypes";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import ResumeAnalysisDialog from "./ResumeAnalysisDialog";

type SavedResume = { _id: string; name: string; uploadedAt?: string };


export default function ApplyToJob({ jobId, jobTitle, initiallyOpen = false, triggerLabel = "Apply", triggerClassName = primaryAction }: {
  jobId: string;
  jobTitle: string;
  initiallyOpen?: boolean;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const navigate = useNavigate();
  const submission = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(initiallyOpen);
  const [resumes, setResumes] = useState<SavedResume[] | null>(null);
  const [resumeId, setResumeId] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<{ resumes: SavedResume[] }>>("/api/v1/resume", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResumes(data.data.resumes);
      }).catch(failure => {
        if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load your resumes."));
      });
    return () => controller.abort();
  }, [open, retry]);

  useEffect(() => () => submission.current?.abort(), []);

  function changeOpen(nextOpen: boolean) {
    if (submission.current) return;
    if (nextOpen) {
      setResumes(null);
      setResumeId("");
      setError("");
    }
    setOpen(nextOpen);
  }

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resumeId || submission.current) return;
    const controller = new AbortController();
    submission.current = controller;
    setSubmitting(true);
    setError("");
    try {
      await axiosCall.post("/api/applications", { jobId, resumeId }, { signal: controller.signal });
      if (!controller.signal.aborted) navigate("/my-applications");
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not submit your application."));
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger render={<Button type="button" className={triggerClassName} />}>{triggerLabel}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-foreground/40 dark:bg-background/75 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover font-sans text-popover-foreground shadow-2xl outline-none">
          <header className="border-b border-border p-4">
            <Dialog.Title className="text-lg font-semibold">Apply for {jobTitle}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted-foreground">Choose one saved resume to submit with your application.</Dialog.Description>
          </header>
          <form onSubmit={apply} className="flex min-h-0 flex-col">
            <div className="min-h-0 space-y-3 overflow-y-auto p-4">
              {!resumes && !error && <p role="status" className="text-sm text-muted-foreground">Loading resumes…</p>}
              {resumes?.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  You have no saved resumes. <Link to="/profile" className="text-primary underline">Go to your profile to add one.</Link>
                </p>
              )}
              {!!resumes?.length && (
                <fieldset disabled={submitting} className="space-y-2">
                  <legend className="sr-only">Saved resumes</legend>
                  {resumes.map(resume => (
                    <label key={resume._id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3 hover:border-ring has-checked:border-ring has-checked:bg-accent has-disabled:cursor-default">
                      <input type="radio" name="resume" value={resume._id} checked={resumeId === resume._id} onChange={() => setResumeId(resume._id)} className="accent-primary" />
                      <FileText aria-hidden="true" className="size-4 shrink-0 text-primary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium break-words">{resume.name}</span>
                        {resume.uploadedAt && <time dateTime={resume.uploadedAt} className="text-xs text-muted-foreground">{new Date(resume.uploadedAt).toLocaleDateString()}</time>}
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              {error && <p role="alert" className="text-sm bridgein-theme text-error-foreground">{error}</p>}
              {error && !resumes && (
                <Button type="button" variant="outline" className={secondaryAction} onClick={() => {
                  setError("");
                  setRetry(attempt => attempt + 1);
                }}>Try Again</Button>
              )}
            </div>
            <footer className="flex flex-wrap justify-end gap-2 border-t border-border p-4">
              <ResumeAnalysisDialog jobId={jobId} resumeId={resumeId} disabled={submitting} />
              <Dialog.Close render={<Button type="button" disabled={submitting} variant="outline" className={secondaryAction} />}>Cancel</Dialog.Close>
              <Button type="submit" disabled={!resumeId || submitting} className={primaryAction}>
                {submitting ? "Submitting…" : "Submit Application"}
              </Button>
            </footer>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
