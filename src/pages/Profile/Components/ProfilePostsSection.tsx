import { Inbox } from "lucide-react";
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
  onPostDeleted: (postId: string) => void;
}

export default function ProfilePostsSection({
  posts,
  author,
  isOwner,
  isLoading,
  error,
  onRetry,
  onPostDeleted,
}: ProfilePostsSectionProps) {
  return (
    <section aria-labelledby="profile-posts-heading" className="grid gap-4">
      <h2 id="profile-posts-heading" className="text-xl font-semibold tracking-tight">Posts</h2>
      {isLoading ? (
        <ProfilePostsSkeleton />
      ) : error ? (
        <ProfileErrorState message={error} onRetry={onRetry} />
      ) : posts.length === 0 ? (
        <GlassCard className="flex min-h-60 flex-col items-center justify-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary">
            <Inbox className="size-5 text-primary" aria-hidden="true" />
          </span>
          <h3 className="text-xl font-semibold text-foreground">No posts yet</h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isOwner
              ? "Share your first post to start building your professional story."
              : `${author.name} hasn't shared any posts yet.`}
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {posts.map((post) => (
            <ProfilePostCard
              key={post._id}
              post={post}
              author={author}
              isOwner={isOwner}
              onPostDeleted={onPostDeleted}
            />
          ))}
        </div>
      )}
    </section>
  );
}
