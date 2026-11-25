import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Building2, CalendarDays, Mail, MapPin } from "lucide-react";
import type { ProfileUser } from "../types";
import { formatCount, formatJoinedDate, getInitials } from "../utils";
import GlassCard from "./GlassCard";

interface ProfileHeaderProps {
  profile: ProfileUser;
  postCount: number;
  children: ReactNode;
  onShowConnections: (mode: "followers" | "following") => void;
}

const stats = [
  { key: "posts", label: "Posts" },
  { key: "followers", label: "Followers" },
  { key: "following", label: "Following" },
] as const;

export default function ProfileHeader({ profile, postCount, children, onShowConnections }: ProfileHeaderProps) {
  const isRecruiter = profile.role === "recruiter";
  const description = profile.description || profile.bio;
  const joined = formatJoinedDate(profile.createdAt);
  const values: Record<(typeof stats)[number]["key"], number> = {
    posts: postCount,
    followers: profile.followersCount ?? 0,
    following: profile.followingCount ?? 0,
  };

  return (
    <GlassCard className="overflow-hidden p-0">
      <div
        aria-hidden="true"
        className="h-20 border-b border-violet-400/15 bg-[#12121A] bg-[radial-gradient(ellipse_at_top_right,#39245B,transparent_75%)] sm:h-28"
      />
      <div className="relative px-4 pb-5 sm:px-6 sm:pb-6">
        <div className="-mt-9 mb-4 flex flex-wrap items-end justify-between gap-3 sm:-mt-11">
          <div className="grid size-18 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-[#17171F] bg-violet-950 text-xl font-semibold text-violet-200 sm:size-22">
            {profile.avatar ? (
              <img src={profile.avatar} alt="" className="size-full object-cover" />
            ) : getInitials(profile.name)}
          </div>
          {children}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight break-words text-zinc-100 sm:text-3xl">
              {profile.name}
            </h1>
            <Badge
              variant="outline"
              className="h-6 rounded-full border-violet-400/25 bg-violet-500/15 px-2.5 text-xs font-medium text-violet-200"
            >
              {isRecruiter ? "Recruiter" : profile.role === "candidate" ? "Candidate" : "User"}
            </Badge>
          </div>

          {(profile.headline || description) && (
            <p className="mt-3 text-base font-normal leading-relaxed text-zinc-300">
              {profile.headline || description}
            </p>
          )}
          {profile.headline && description && (
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{description}</p>
          )}
          {!!profile.skills?.length && (
            <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((skill, index) => (
                <li key={`${skill}-${index}`}>
                  <Badge className="rounded-full bg-violet-500/15 text-violet-200">{skill}</Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-400">
            {profile.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-violet-300" aria-hidden="true" />
                {profile.location}
              </span>
            )}
            {profile.company && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="size-4 text-violet-400" aria-hidden="true" />
                {profile.company}
              </span>
            )}
            {profile.email && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Mail className="size-4 text-violet-300" aria-hidden="true" />
                <span className="truncate">{profile.email}</span>
              </span>
            )}
            {joined && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 text-zinc-500" aria-hidden="true" />
                Joined {joined}
              </span>
            )}
          </div>

          <div className="mt-6 grid max-w-sm grid-cols-3 divide-x divide-white/10 rounded-lg border border-white/10 bg-black/15">
            {stats.map((stat) => {
              const count = (
                <>
                  <span className="block text-lg font-semibold tabular-nums text-zinc-100">
                    {formatCount(values[stat.key])}
                  </span>
                  <span className="block text-xs text-zinc-400">{stat.label}</span>
                </>
              );
              const key = stat.key;
              return key === "posts" ? (
                <div key={key} className="px-2 py-3 text-center">{count}</div>
              ) : (
                <button key={key} type="button" aria-haspopup="dialog" onClick={() => onShowConnections(key)}
                  className="px-2 py-3 text-center hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-violet-400">
                  {count}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
