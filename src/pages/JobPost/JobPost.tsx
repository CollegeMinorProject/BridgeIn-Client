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
    <section className="mx-auto max-w-4xl space-y-4 px-4 py-6 font-sans text-foreground sm:px-6 sm:py-9 lg:px-8">
      <Link to="/search?category=job" className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Browse jobs</Link>
      {error && <p role="alert" className="rounded-lg bridgein-theme bg-error p-3 text-sm text-error-foreground">{error}</p>}
      {!job && !error && <p role="status" className="text-sm text-muted-foreground">Loading job…</p>}
      {job && (
        <article className="grid gap-5 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
              <p className="text-sm text-muted-foreground">{[job.company_name, job.location].filter(Boolean).join(" · ")}</p>
            </div>
            {job.isOpen ? (
              candidate ? (
                <ApplyToJob jobId={job._id} jobTitle={job.title} initiallyOpen={state?.startApplication === true} />
              ) : (
                <p className="text-sm text-muted-foreground">Only candidate accounts can apply.</p>
              )
            ) : (
              <p className="text-sm text-muted-foreground">This job is closed.</p>
            )}
          </header>
          {job.description && <p className="text-sm whitespace-pre-wrap wrap-anywhere text-foreground">{job.description}</p>}
          {job.requirements && <section><h2 className="mb-2 font-medium">Requirements</h2><p className="text-sm whitespace-pre-wrap wrap-anywhere text-muted-foreground">{Array.isArray(job.requirements) ? job.requirements.join("\n") : job.requirements}</p></section>}
        </article>
      )}
    </section>
  );
}
