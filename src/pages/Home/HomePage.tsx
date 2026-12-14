import { Tabs } from "@base-ui/react/tabs";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BriefcaseBusiness, FileText, LoaderCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import ApplyToJob from "../JobPost/ApplyToJob";
import type { ApiEnvelope, RecruiterJob } from "../Profile/types";
import { errorMessage, formatRelativeTime, getInitials } from "../Profile/utils";
import SearchBar from "./Components/SearchComponet";
import PostCard from "./Components/CardComponent";

type FeedPost = {
  _id: string;
  author: { _id: string; name: string; avatar?: string } | null;
  text: string;
  image?: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
};

type FeedJob = Pick<RecruiterJob, "_id" | "title" | "company_name" | "location" | "description"> & {
  employer: { _id: string; name: string } | null;
};
type FeedView = "posts" | "jobs";
type Feed = { posts: FeedPost[] } | { jobs: FeedJob[] };

function FeedJobCard({ job }: { job: FeedJob }) {
  const canApply = useAuthTokenStore(state => state.user?.role === "candidate");
  const companyAndLocation = [job.company_name, job.location].filter(Boolean).join(" · ");

  return (
    <article className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <header className="flex min-w-0 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
          <BriefcaseBusiness aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold break-words">
            <Link to={`/JobPost/${job._id}`} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {job.title}
            </Link>
          </h2>
          {companyAndLocation && <p className="mt-1 text-sm break-words text-muted-foreground">{companyAndLocation}</p>}
        </div>
      </header>
      {job.description && <p className="mt-4 line-clamp-3 text-sm leading-relaxed break-words">{job.description}</p>}
      {(job.employer || canApply) && (
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          {job.employer && (
            <Link to={`/profile/${job.employer._id}`} className="min-w-0 rounded-sm text-sm font-medium break-words text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {job.employer.name}
            </Link>
          )}
          {canApply && <ApplyToJob jobId={job._id} jobTitle={job.title} triggerLabel="Apply Now"
            triggerClassName="ml-auto h-11 rounded-lg px-4 text-sm transition-colors motion-reduce:transition-none" />}
          {canApply && (
            <Link
              to="/ai-demo-interview"
              state={{ jobId: job._id }}
              aria-label={`Demo Interview for ${job.title}`}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              Demo Interview
            </Link>
          )}
        </footer>
      )}
    </article>
  );
}

function FollowingFeed({ view }: { view: FeedView }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState("");
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    const endpoint = view === "jobs" ? "/user/feed/jobs" : "/user/feed";
    void axiosCall.get<ApiEnvelope<Feed>>(endpoint, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setFeed(data.data); })
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load your feed.")); });
    return () => controller.abort();
  }, [view]);

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold">Couldn’t load {view}</h2>
        <p className="mt-1 text-sm break-words text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!feed) {
    return (
      <div role="status" className="flex min-h-32 items-center justify-center gap-2 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        Loading {view}…
      </div>
    );
  }

  const items = "jobs" in feed ? feed.jobs : feed.posts;
  if (items.length === 0) {
    const jobs = view === "jobs";
    const Icon = jobs ? BriefcaseBusiness : FileText;
    return (
      <div className="grid justify-items-center rounded-xl border border-border bg-card px-5 py-10 text-center">
        <Icon aria-hidden="true" className="size-6 text-primary" />
        <h2 className="mt-3 text-base font-semibold">{jobs ? "No jobs yet" : "No posts yet"}</h2>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          {jobs ? "No open jobs from people you follow yet." : "No posts from people you follow yet."}
        </p>
      </div>
    );
  }

  return (
    <motion.div
      className="grid gap-4"
      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {"jobs" in feed ? feed.jobs.map(job => <FeedJobCard key={job._id} job={job} />)
        : feed.posts.map(post => (
          <PostCard key={post._id} post={{
            id: post._id,
            authorId: post.author?._id,
            username: post.author?.name ?? "Deleted user",
            avatarUrl: post.author?.avatar,
            imageUrl: post.image,
            caption: post.text,
            likes: post.likesCount,
            comments: post.commentsCount,
            isLikedByMe: post.isLikedByMe,
            timeAgo: formatRelativeTime(post.createdAt) ?? "",
          }} />
        ))}
    </motion.div>
  );
}

const feedViews = [
  { value: "posts", label: "Posts", icon: FileText },
  { value: "jobs", label: "Jobs", icon: BriefcaseBusiness },
] as const;

export default function Home() {
  const user = useAuthTokenStore(state => state.user);

  return (
    <div className="mx-auto max-w-170 px-4 pt-6 pb-8 font-sans text-foreground sm:px-6 sm:pt-9 xl:max-w-260 xl:px-8 xl:pt-12">
      <header className="border-b border-border pb-5 sm:pb-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Home</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Posts and jobs from people you follow.
        </p>
      </header>

      <div className="mt-4 grid gap-4 sm:mt-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-8">
        <div className="min-w-0 self-start xl:col-start-2 xl:row-start-1">
          <SearchBar home />
          {user && (
            <Link
              to="/profile"
              className="group mt-4 hidden items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none xl:flex"
              aria-label={`View your profile, ${user.name}`}
            >
              <Avatar className="size-10 shrink-0" aria-hidden="true">
                {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{user.name}</span>
                <span className="block truncate text-sm text-muted-foreground">View profile</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            </Link>
          )}
        </div>
        <Tabs.Root defaultValue="posts" className="min-w-0 xl:col-start-1 xl:row-start-1">
          <Tabs.List aria-label="Home feed" className="flex gap-1 border-b border-border">
            {feedViews.map(({ value, label, icon: Icon }) => (
              <Tabs.Tab
                key={value}
                value={value}
                render={<Button variant="ghost" className="h-11 flex-1 touch-manipulation gap-2 rounded-t-lg border-b-2 px-4 text-sm text-muted-foreground transition-colors data-active:border-b-primary data-active:font-semibold data-active:text-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:flex-none" />}
              >
                <Icon data-icon="inline-start" aria-hidden="true" />
                {label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {feedViews.map(({ value }) => (
            <Tabs.Panel key={value} value={value} className="mt-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <FollowingFeed view={value} />
            </Tabs.Panel>
          ))}
        </Tabs.Root>
      </div>
    </div>
  );
}
