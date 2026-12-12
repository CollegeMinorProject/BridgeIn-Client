import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  MapPin,
  Users,
} from "lucide-react";
import ApplyToJob from "@/pages/JobPost/ApplyToJob";
import type { RecruiterJob } from "../types";
import { formatRelativeTime } from "../utils";
import GlassCard from "./GlassCard";
import { ProfileErrorState } from "./ProfileSkeleton";

interface RecruiterJobPostsSectionProps {
  jobs: RecruiterJob[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  recruiterName: string;
  canApply: boolean;
}

function JobCard({ job, canApply }: { job: RecruiterJob; canApply: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const posted = formatRelativeTime(job.createdAt);
  const requirements = Array.isArray(job.requirements)
    ? job.requirements
    : job.requirements?.split(/\n+/).filter(Boolean) ?? [];

  return (
    <GlassCard className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg font-semibold leading-snug wrap-anywhere text-foreground">
          {job.title}
        </h3>
        <Badge
          variant="outline"
          className={
            job.isOpen === false
              ? "h-6 rounded-full border-border bg-muted px-2.5 text-xs text-muted-foreground"
              : "h-6 rounded-full border-border bg-secondary px-2.5 text-xs text-secondary-foreground"
          }
        >
          {job.isOpen === false ? "Closed" : "Open"}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm wrap-anywhere text-muted-foreground">
        {job.company_name && (
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-4 text-primary" aria-hidden="true" />
            {job.company_name}
          </span>
        )}
        {job.location && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {job.location}
          </span>
        )}
        {posted && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
            {posted}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {job.job_type && (
          <Badge
            variant="outline"
            className="h-6 rounded-full border-border bg-secondary px-2.5 text-xs text-primary"
          >
            {job.job_type}
          </Badge>
        )}
        {requirements.slice(0, expanded ? undefined : 2).map((requirement) => (
          <Badge
            key={requirement}
            variant="outline"
            className="h-6 max-w-full rounded-full border-border bg-muted px-2.5 text-xs text-foreground"
          >
            <span className="truncate">{requirement}</span>
          </Badge>
        ))}
        {!expanded && requirements.length > 2 && (
          <Badge
            variant="outline"
            className="h-6 rounded-full border-border bg-muted px-2.5 text-xs text-muted-foreground"
          >
            +{requirements.length - 2}
          </Badge>
        )}
      </div>

      {job.image && (
        <img
          src={job.image}
          alt=""
          loading="lazy"
          width={640}
          height={360}
          className="h-36 w-full rounded-lg border border-border object-cover"
        />
      )}

      {job.description && (
        <p
          className={`text-sm leading-relaxed wrap-anywhere text-foreground ${
            expanded ? "" : "line-clamp-3"
          }`}
        >
          {job.description}
        </p>
      )}

      {expanded && requirements.length > 0 && (
        <div className="space-y-2 rounded-lg border border-border bg-muted p-4">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Requirements
          </span>
          <ul className="list-inside list-disc space-y-1 text-sm wrap-anywhere text-muted-foreground">
            {requirements.map((requirement) => (
              <li key={requirement}>{requirement}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="h-11 flex-1 rounded-lg border border-border bg-secondary px-4 text-sm font-medium text-foreground transition-colors motion-reduce:transition-none hover:border-ring hover:bg-accent"
        >
          {expanded ? "Hide Details" : "View Details"}
          <ChevronDown
            className={`size-4 motion-safe:transition-transform ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </Button>
        {canApply && job.isOpen && <ApplyToJob jobId={job._id} jobTitle={job.title} triggerLabel="Apply Now" triggerClassName="h-11 rounded-lg px-3 text-sm transition-colors motion-reduce:transition-none" />}
      </div>
    </GlassCard>
  );
}

export default function RecruiterJobPostsSection({
  jobs,
  isLoading,
  error,
  onRetry,
  recruiterName,
  canApply,
}: RecruiterJobPostsSectionProps) {
  return (
    <section aria-labelledby="recruiter-jobs-heading" className="space-y-4">
      <h2 id="recruiter-jobs-heading" className="text-xl font-semibold tracking-tight">Job Posts</h2>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-busy="true">
          {[0, 1].map((item) => (
            <GlassCard key={item} className="space-y-4">
              <div className="h-6 w-2/3 motion-safe:animate-pulse rounded-lg bg-muted" />
              <div className="h-4 w-1/2 motion-safe:animate-pulse rounded-lg bg-muted" />
              <div className="h-20 w-full motion-safe:animate-pulse rounded-lg bg-muted" />
            </GlassCard>
          ))}
        </div>
      ) : error ? (
        <ProfileErrorState message={error} onRetry={onRetry} />
      ) : jobs.length === 0 ? (
        <GlassCard
          className="flex min-h-60 flex-col items-center justify-center gap-3 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary">
            <BriefcaseBusiness className="size-5 text-primary" aria-hidden="true" />
          </span>
          <h3 className="text-xl font-semibold text-foreground">No job posts yet</h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {recruiterName} hasn't published any open roles.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {jobs.map(job => (
            <JobCard key={job._id} job={job} canApply={canApply} />
          ))}
        </div>
      )}
    </section>
  );
}
