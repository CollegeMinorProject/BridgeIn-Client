import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope, RecruiterJob } from "../Profile/types";
import { errorMessage } from "../Profile/utils";
import ApplyToJob from "./ApplyToJob";

export default function JobPost() {
  const { id } = useParams();
  if (!id) return null;
  return <JobDetails key={id} id={id} />;
}

function JobDetails({ id }: { id: string }) {
  const candidate = useAuthTokenStore(state => state.user?.role === "candidate");
  const { state } = useLocation();
  const [job, setJob] = useState<RecruiterJob | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<RecruiterJob>>(`/post/jobs/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setJob(data.data);
      }).catch(failure => {
        if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load this job."));
      });
    return () => controller.abort();
  }, [id]);

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 font-sans text-zinc-100 sm:py-8">
      <Link to="/search?category=job" className="text-sm text-violet-300 underline">Browse jobs</Link>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {!job && !error && <p role="status" className="text-sm text-zinc-400">Loading job…</p>}
      {job && (
        <article className="space-y-5 rounded-xl border border-white/10 bg-white/5 p-5">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
              <p className="text-sm text-zinc-400">{[job.company_name, job.location].filter(Boolean).join(" · ")}</p>
            </div>
            {job.isOpen ? (
              candidate ? (
                <div className="flex flex-wrap items-center gap-2">
                  <ApplyToJob jobId={job._id} jobTitle={job.title} screening />
                  <ApplyToJob jobId={job._id} jobTitle={job.title} initiallyOpen={state?.startApplication === true} />
                </div>
              ) : (
                <p className="text-sm text-zinc-400">Only candidate accounts can apply.</p>
              )
            ) : (
              <p className="text-sm text-zinc-400">This job is closed.</p>
            )}
          </header>
          {job.description && <p className="text-sm whitespace-pre-wrap text-zinc-200">{job.description}</p>}
          {job.requirements && <section><h2 className="mb-2 font-medium">Requirements</h2><p className="text-sm whitespace-pre-wrap text-zinc-300">{Array.isArray(job.requirements) ? job.requirements.join("\n") : job.requirements}</p></section>}
        </article>
      )}
    </section>
  );
}
