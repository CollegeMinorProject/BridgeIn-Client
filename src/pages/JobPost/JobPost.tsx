import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import { primaryAction } from "../Applications/applicationTypes";
import type { ApiEnvelope, RecruiterJob } from "../Profile/types";
import { errorMessage } from "../Profile/utils";

type SavedResume = { _id: string; name: string };

export default function JobPost() {
  const { id } = useParams();
  const candidate = useAuthTokenStore(state => state.user?.role === "candidate");
  const navigate = useNavigate();
  const [job, setJob] = useState<RecruiterJob | null>(null);
  const [resumes, setResumes] = useState<SavedResume[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      axiosCall.get<ApiEnvelope<RecruiterJob>>(`/post/jobs/${encodeURIComponent(id)}`, options),
      candidate ? axiosCall.get<ApiEnvelope<{ resumes: SavedResume[] }>>("/api/v1/resume", options) : null,
    ]).then(([jobResult, resumeResult]) => {
      if (controller.signal.aborted) return;
      setJob(jobResult.data.data);
      setResumes(resumeResult?.data.data.resumes ?? null);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load this job."));
    });
    return () => controller.abort();
  }, [candidate, id]);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const resumeId = new FormData(event.currentTarget).get("resume");
    if (!resumeId) return;
    setBusy(true);
    setError("");
    try {
      await axiosCall.post("/api/applications", { jobId: id, resumeId });
      navigate("/my-applications");
    } catch (failure) {
      setError(errorMessage(failure, "Could not submit your application."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 font-sans text-zinc-100 sm:py-8">
      <Link to="/search?category=job" className="text-sm text-violet-300 underline">Browse jobs</Link>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {!job && !error && <p role="status" className="text-sm text-zinc-400">Loading job…</p>}
      {job && (
        <article className="space-y-5 rounded-xl border border-white/10 bg-white/5 p-5">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
            <p className="text-sm text-zinc-400">{[job.company_name, job.location].filter(Boolean).join(" · ")}</p>
          </header>
          {job.description && <p className="text-sm whitespace-pre-wrap text-zinc-200">{job.description}</p>}
          {job.requirements && <section><h2 className="mb-2 font-medium">Requirements</h2><p className="text-sm whitespace-pre-wrap text-zinc-300">{Array.isArray(job.requirements) ? job.requirements.join("\n") : job.requirements}</p></section>}
          {!job.isOpen && <p className="text-sm text-zinc-400">This job is closed.</p>}
          {candidate && job.isOpen && resumes && (
            <div className="border-t border-white/10 pt-4">
              {resumes.length ? (
                <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm text-zinc-200">
                    Resume to submit
                    <select name="resume" required className="h-9 rounded-lg border border-white/10 bg-[#12121A] px-2 text-zinc-100 scheme-dark">
                      <option value="">Choose a saved resume</option>
                      {resumes.map(resume => <option key={resume._id} value={resume._id}>{resume.name}</option>)}
                    </select>
                  </label>
                  <Button type="submit" disabled={busy} className={primaryAction}>{busy ? "Submitting…" : "Submit Application"}</Button>
                </form>
              ) : <Link to="/profile" className="text-sm text-violet-300 underline">Add a resume to your profile to apply.</Link>}
            </div>
          )}
        </article>
      )}
    </section>
  );
}
