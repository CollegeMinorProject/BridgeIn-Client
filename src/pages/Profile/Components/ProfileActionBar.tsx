import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BriefcaseBusiness, FileText, MessageSquare, Pencil, Plus, UserCheck, UserMinus, UserPlus } from "lucide-react";

interface ProfileActionBarProps {
  isOwner: boolean;
  isRecruiter: boolean;
  isCandidate: boolean;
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

const actionClass =
  "min-h-11 touch-manipulation gap-2 rounded-lg px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";

export default function ProfileActionBar({
  isOwner,
  isRecruiter,
  isCandidate,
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
          <Button variant="outline" nativeButton={false} render={<Link to="/edit-profile" />} className={actionClass}>
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit Profile
          </Button>
          <Button
            type="button"
            onClick={onAddPost}
            className={actionClass}
          >
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add Post
          </Button>
          {isCandidate && (
            <>
              <Button type="button" onClick={onShowResumes} variant="outline" className={actionClass}>
                <FileText data-icon="inline-start" aria-hidden="true" />
                Show Resumes
              </Button>
              <Button type="button" onClick={onRequestRecruiter} disabled={recruiterRequestPending} variant="outline" className={actionClass}>
                <UserCheck data-icon="inline-start" aria-hidden="true" />
                {recruiterRequestPending ? "Recruiter Request Pending" : "Request Recruiter Access"}
              </Button>
            </>
          )}
          {isRecruiter && (
            <Button type="button" onClick={onAddJobPost} variant="outline" className={actionClass}>
              <BriefcaseBusiness data-icon="inline-start" aria-hidden="true" />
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
              variant="outline" className={actionClass}
            >
              {followAction.isFollowing
                ? <UserMinus data-icon="inline-start" aria-hidden="true" />
                : <UserPlus data-icon="inline-start" aria-hidden="true" />}
              {followAction.isFollowing ? "Unfollow" : "Follow"}
            </Button>
          )}
          <Button
            type="button"
            onClick={onMessage}
            className={actionClass}
          >
            <MessageSquare data-icon="inline-start" aria-hidden="true" />
            Message
          </Button>
        </>
      )}
    </div>
  );
}
