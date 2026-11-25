import { Badge } from "@/components/ui/badge";
import { FileText, Inbox } from "lucide-react";
import type { ProfilePost, ProfileUser } from "../types";
import GlassCard from "./GlassCard";
import ProfilePostCard from "./ProfilePostCard";
import { ProfileErrorState, ProfilePostsSkeleton } from "./ProfileSkeleton";

interface ProfilePostsSectionProps {
  posts: ProfilePost[];
  author: ProfileUser;
  isOwner: boolean;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function ProfilePostsSection({
  posts,
  author,
  isOwner,
  isLoading,
  error,
  onRetry,
}: ProfilePostsSectionProps) {
  return (
    <section aria-labelledby="profile-posts-heading" className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 backdrop-blur-xl">
          <FileText className="size-4 text-violet-400" aria-hidden="true" />
        </span>
        <h2
          id="profile-posts-heading"
          className="text-2xl font-semibold text-zinc-100"
        >
          Posts
        </h2>
        <Badge
          variant="outline"
          className="h-6 rounded-full border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300"
        >
          {posts.length}
        </Badge>
      </div>

      {isLoading ? (
        <ProfilePostsSkeleton />
      ) : error ? (
        <ProfileErrorState message={error} onRetry={onRetry} />
      ) : posts.length === 0 ? (
        <GlassCard className="flex min-h-60 flex-col items-center justify-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border border-white/10 bg-violet-500/10">
            <Inbox className="size-5 text-violet-300" aria-hidden="true" />
          </span>
          <h3 className="text-xl font-semibold text-zinc-100">No posts yet</h3>
          <p className="max-w-sm text-sm text-zinc-400">
            {isOwner
              ? "Share your first post to start building your professional story."
              : `${author.name} hasn't shared any posts yet.`}
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <ProfilePostCard
              key={post._id}
              post={post}
              author={author}
              isOwner={isOwner}
            />
          ))}
        </div>
      )}
    </section>
  );
}
