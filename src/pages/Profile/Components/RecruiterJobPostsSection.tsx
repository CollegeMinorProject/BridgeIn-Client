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
}

function JobCard({ job, glow }: { job: RecruiterJob; glow?: "cyan" }) {
  const [expanded, setExpanded] = useState(false);
  const posted = formatRelativeTime(job.createdAt);
  const requirements = Array.isArray(job.requirements)
    ? job.requirements
    : job.requirements?.split(/\n+/).filter(Boolean) ?? [];

  return (
    <GlassCard hover glow={glow} className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-xl font-semibold leading-snug text-zinc-100">
          {job.title}
        </h3>
        <Badge
          variant="outline"
          className={
            job.isOpen === false
              ? "h-6 rounded-full border-white/10 bg-white/5 px-2.5 text-xs text-zinc-400"
              : "h-6 rounded-full border-green-500/30 bg-green-500/10 px-2.5 text-xs text-green-400"
          }
        >
          {job.isOpen === false ? "Closed" : "Open"}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-400">
        {job.company_name && (
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-4 text-violet-400" aria-hidden="true" />
            {job.company_name}
          </span>
        )}
        {job.location && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-cyan-400" aria-hidden="true" />
            {job.location}
          </span>
        )}
        {posted && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-zinc-500" aria-hidden="true" />
            {posted}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {job.job_type && (
          <Badge
            variant="outline"
            className="h-6 rounded-full border-cyan-400/30 bg-cyan-500/10 px-2.5 text-xs text-cyan-300"
          >
            {job.job_type}
          </Badge>
        )}
        {requirements.slice(0, expanded ? undefined : 2).map((requirement) => (
          <Badge
            key={requirement}
            variant="outline"
            className="h-6 max-w-full rounded-full border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300"
          >
            <span className="truncate">{requirement}</span>
          </Badge>
        ))}
        {!expanded && requirements.length > 2 && (
          <Badge
            variant="outline"
            className="h-6 rounded-full border-white/10 bg-white/5 px-2.5 text-xs text-zinc-400"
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
          className="h-36 w-full rounded-lg border border-white/10 object-cover"
        />
      )}

      {job.description && (
        <p
          className={`text-base font-normal leading-relaxed text-zinc-300 ${
            expanded ? "" : "line-clamp-3"
          }`}
        >
          {job.description}
        </p>
      )}

      {expanded && requirements.length > 0 && (
        <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-4">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Users className="size-4 text-cyan-400" aria-hidden="true" />
            Requirements
          </span>
          <ul className="list-inside list-disc space-y-1 text-sm text-zinc-400">
            {requirements.map((requirement) => (
              <li key={requirement}>{requirement}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto border-t border-white/10 pt-4">
        <Button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="h-9 w-full rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-4 text-sm font-medium text-cyan-200 transition-all duration-300 hover:border-cyan-300/50 hover:bg-cyan-500/20"
        >
          {expanded ? "Hide Details" : "View Details"}
          <ChevronDown
            className={`size-4 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </Button>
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
}: RecruiterJobPostsSectionProps) {
  return (
    <section aria-labelledby="recruiter-jobs-heading" className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 backdrop-blur-xl">
          <BriefcaseBusiness className="size-4 text-cyan-400" aria-hidden="true" />
        </span>
        <h2
          id="recruiter-jobs-heading"
          className="text-2xl font-semibold text-zinc-100"
        >
          Job Posts
        </h2>
        <Badge
          variant="outline"
          className="h-6 rounded-full border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300"
        >
          {jobs.length}
        </Badge>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-busy="true">
          {[0, 1].map((item) => (
            <GlassCard key={item} className="space-y-4">
              <div className="h-6 w-2/3 animate-pulse rounded-lg bg-white/10" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-white/10" />
              <div className="h-20 w-full animate-pulse rounded-lg bg-white/10" />
            </GlassCard>
          ))}
        </div>
      ) : error ? (
        <ProfileErrorState message={error} onRetry={onRetry} />
      ) : jobs.length === 0 ? (
        <GlassCard
          glow="cyan"
          className="flex min-h-60 flex-col items-center justify-center gap-3 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10">
            <BriefcaseBusiness className="size-5 text-cyan-300" aria-hidden="true" />
          </span>
          <h3 className="text-xl font-semibold text-zinc-100">No job posts yet</h3>
          <p className="max-w-sm text-sm text-zinc-400">
            {recruiterName} hasn't published any open roles.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {jobs.map((job, index) => (
            <JobCard key={job._id} job={job} glow={index === 0 ? "cyan" : undefined} />
          ))}
        </div>
      )}
    </section>
  );
}
