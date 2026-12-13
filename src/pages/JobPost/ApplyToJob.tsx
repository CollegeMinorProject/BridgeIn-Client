import { Dialog } from "@base-ui/react/dialog";
import { FileText, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { primaryAction } from "../Applications/applicationTypes";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import ResumeAnalysisDialog from "./ResumeAnalysisDialog";

type SavedResume = { _id: string; name: string; uploadedAt?: string };

const secondaryAction = "rounded-lg border border-white/10 bg-white/5 px-3 text-zinc-200 hover:bg-white/10 focus-visible:ring-violet-400";

export default function ApplyToJob({ jobId, jobTitle, initiallyOpen = false, triggerLabel = "Apply", triggerClassName = primaryAction, screening = false }: {
  jobId: string;
  jobTitle: string;
  initiallyOpen?: boolean;
  triggerLabel?: string;
  triggerClassName?: string;
  screening?: boolean;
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
        if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load your résumés."));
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
    if (screening || !resumeId || submission.current) return;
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
      <Dialog.Trigger render={<Button type="button" className={screening ? secondaryAction : triggerClassName} />}>
        {screening ? <><Sparkles aria-hidden="true" /> Screen Résumé with AI</> : triggerLabel}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/70 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#12121A] font-sans text-zinc-100 shadow-2xl outline-none">
          <header className="border-b border-white/10 p-4">
            <Dialog.Title className="text-lg font-semibold">{screening ? `Screen your résumé for ${jobTitle}` : `Apply for ${jobTitle}`}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-zinc-400">
              {screening ? "Choose a saved résumé to check how it matches this job." : "Choose one saved résumé to submit with your application."}
            </Dialog.Description>
          </header>
          <form onSubmit={apply} className="flex min-h-0 flex-col">
            <div className="min-h-0 space-y-3 overflow-y-auto p-4">
              {!resumes && !error && <p role="status" className="text-sm text-zinc-400">Loading résumés…</p>}
              {resumes?.length === 0 && (
                <p className="text-sm text-zinc-300">
                  You have no saved résumés. <Link to="/profile" className="text-violet-300 underline">Go to your profile to add one.</Link>
                </p>
              )}
              {!!resumes?.length && (
                <fieldset disabled={submitting} className="space-y-2">
                  <legend className="sr-only">Saved résumés</legend>
                  {resumes.map(resume => (
                    <label key={resume._id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3 hover:border-violet-400/40 has-checked:border-violet-400/60 has-checked:bg-violet-500/10 has-disabled:cursor-default">
                      <input type="radio" name="resume" value={resume._id} checked={resumeId === resume._id} onChange={() => setResumeId(resume._id)} className="accent-violet-500" />
                      <FileText aria-hidden="true" className="size-4 shrink-0 text-violet-300" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium break-words">{resume.name}</span>
                        {resume.uploadedAt && <time dateTime={resume.uploadedAt} className="text-xs text-zinc-400">{new Date(resume.uploadedAt).toLocaleDateString()}</time>}
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              {error && !resumes && (
                <Button type="button" className={secondaryAction} onClick={() => {
                  setError("");
                  setRetry(attempt => attempt + 1);
                }}>Try Again</Button>
              )}
            </div>
            <footer className="flex flex-wrap justify-end gap-2 border-t border-white/10 p-4">
              <Dialog.Close render={<Button type="button" disabled={submitting} className={secondaryAction} />}>Cancel</Dialog.Close>
              <ResumeAnalysisDialog jobId={jobId} resumeId={resumeId} disabled={submitting} />
              {!screening && (
                <Button type="submit" disabled={!resumeId || submitting} className={primaryAction}>
                  {submitting ? "Submitting…" : "Submit Application"}
                </Button>
              )}
            </footer>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
