import { Button } from "@/components/ui/button";
import { BriefcaseBusiness, FileText, MessageSquare, Pencil, Plus, UserCheck, UserMinus, UserPlus } from "lucide-react";

interface ProfileActionBarProps {
  isOwner: boolean;
  isRecruiter: boolean;
  isCandidate: boolean;
  onEditProfile: () => void;
  onAddPost: () => void;
  onAddJobPost: () => void;
  onShowResumes: () => void;
  onRequestRecruiter: () => void;
  recruiterRequestPending: boolean;
  followAction?: {
    isFollowing: boolean;
    pending: boolean;
    onToggle: () => void;
  };
  onMessage: () => void;
}

const glassButton =
  "h-10 rounded-lg border border-white/10 bg-white/5 px-4 text-sm font-medium text-zinc-100 hover:border-white/20 hover:bg-white/[0.08] focus-visible:ring-violet-500/50";

export default function ProfileActionBar({
  isOwner,
  isRecruiter,
  isCandidate,
  onEditProfile,
  onAddPost,
  onAddJobPost,
  onShowResumes,
  onRequestRecruiter,
  recruiterRequestPending,
  followAction,
  onMessage,
}: ProfileActionBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isOwner ? (
        <>
          <Button type="button" onClick={onEditProfile} className={glassButton}>
            <Pencil className="size-4" aria-hidden="true" />
            Edit Profile
          </Button>
          <Button
            type="button"
            onClick={onAddPost}
            className="h-10 rounded-lg bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-500 focus-visible:ring-violet-400/50"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add Post
          </Button>
          {isCandidate && (
          <>
            <Button type="button" onClick={onShowResumes} className={glassButton}>
              <FileText className="size-4" aria-hidden="true" />
              Show Resumes
            </Button>
            <Button type="button" onClick={onRequestRecruiter} disabled={recruiterRequestPending} className={glassButton}>
              <UserCheck className="size-4" aria-hidden="true" />
              {recruiterRequestPending ? "Recruiter Request Pending" : "Request Recruiter Access"}
            </Button>
          </>
        )}
        {isRecruiter && (
            <Button
              type="button"
              onClick={onAddJobPost}
              className="h-10 rounded-lg border border-white/10 bg-white/5 px-4 text-sm font-medium text-zinc-100 hover:bg-white/10 focus-visible:ring-violet-400"
            >
              <BriefcaseBusiness className="size-4" aria-hidden="true" />
              Add Job Post
            </Button>
          )}
        </>
      ) : (
        <>
          {followAction && (
            <Button
              type="button"
              onClick={followAction.onToggle}
              disabled={followAction.pending}
              aria-busy={followAction.pending}
              className={glassButton}
            >
              {followAction.isFollowing
                ? <UserMinus className="size-4" aria-hidden="true" />
                : <UserPlus className="size-4" aria-hidden="true" />}
              {followAction.isFollowing ? "Unfollow" : "Follow"}
            </Button>
          )}
          <Button
            type="button"
            onClick={onMessage}
            className={`${glassButton} border-violet-400/25 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25`}
          >
            <MessageSquare className="size-4" aria-hidden="true" />
            Message
          </Button>
        </>
      )}
    </div>
  );
}
