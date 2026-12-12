import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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

const roleNames = {
  candidate: "Candidate",
  recruiter: "Recruiter",
  employer: "Employer",
  admin: "Admin",
};

export default function ProfileHeader({ profile, postCount, children, onShowConnections }: ProfileHeaderProps) {
  const description = profile.description || profile.bio;
  const joined = formatJoinedDate(profile.createdAt);
  const hasSkills = Boolean(profile.skills?.length);
  const stats = [
    { key: "posts", label: "Posts", value: postCount },
    { key: "followers", label: "Followers", value: profile.followersCount ?? 0 },
    { key: "following", label: "Following", value: profile.followingCount ?? 0 },
  ] as const;
  const details = [
    { key: "location", icon: MapPin, value: profile.location },
    { key: "company", icon: Building2, value: profile.company },
    { key: "email", icon: Mail, value: profile.email },
    { key: "joined", icon: CalendarDays, value: joined ? `Joined ${joined}` : null },
  ].filter(detail => detail.value);

  return (
    <GlassCard className="p-0 sm:p-0">
      <header className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-4 sm:gap-5">
            <Avatar className="size-16 shrink-0 sm:size-20" aria-hidden="true">
              {profile.avatar && <AvatarImage src={profile.avatar} alt="" />}
              <AvatarFallback className="bg-secondary text-xl font-semibold text-secondary-foreground sm:text-2xl">
                {getInitials(profile.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl">
                {profile.name}
              </h1>
              <Badge variant="secondary" className="mt-1.5 h-6 rounded-full px-2.5">
                {roleNames[profile.role] ?? "User"}
              </Badge>
            </div>
          </div>
          {profile.headline && <p className="mt-4 text-base leading-relaxed wrap-anywhere">{profile.headline}</p>}
          {details.length > 0 && (
            <ul aria-label="Profile details" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
              {details.map(({ key, icon: Icon, value }) => (
                <li key={key} className="flex min-w-0 items-start gap-1.5">
                  <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 wrap-anywhere">{value}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border">
          {stats.map(({ key, label, value }) => (
            <div key={key} className="min-w-0">
              <dt className="sr-only">{label}</dt>
              <dd>
                {key === "posts" ? (
                  <span className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-center">
                    <span className="text-lg leading-none font-semibold tabular-nums">{formatCount(value)}</span>
                    <span aria-hidden="true" className="text-xs text-muted-foreground">{label}</span>
                  </span>
                ) : (
                  <Button type="button" variant="ghost" aria-haspopup="dialog" onClick={() => onShowConnections(key)}
                    className="h-auto min-h-16 w-full touch-manipulation flex-col gap-1 rounded-lg px-1 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                    <span className="text-lg leading-none font-semibold tabular-nums">{formatCount(value)}</span>
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </Button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </header>
      <div className="border-t border-border px-4 py-3 sm:px-6">
        {children}
      </div>
      {(description || hasSkills) && (
        <div className={cn("grid gap-5 border-t border-border px-4 py-5 sm:px-6", description && hasSkills && "sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]")}>
          {description && (
            <section aria-labelledby="profile-about">
              <h2 id="profile-about" className="text-sm font-semibold">About</h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted-foreground">{description}</p>
            </section>
          )}
          {hasSkills && (
            <section aria-labelledby="profile-skills">
              <h2 id="profile-skills" className="text-sm font-semibold">Skills</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {profile.skills?.map((skill, index) => (
                  <li key={`${skill}-${index}`} className="min-w-0 max-w-full">
                    <Badge variant="outline" className="h-auto max-w-full rounded-full px-2.5 py-1 wrap-anywhere whitespace-normal">{skill}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </GlassCard>
  );
}
