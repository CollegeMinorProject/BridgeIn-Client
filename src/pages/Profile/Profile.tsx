import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BriefcaseBusiness, FileText } from "lucide-react";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useAuth } from "@/hooks/useAuthhook";
import ProfileActionBar from "./Components/ProfileActionBar";
import ProfileActionDialog from "./Components/ProfileActionDialog";
import ProfileHeader from "./Components/ProfileHeader";
import ProfileConnectionsDialog from "./Components/ProfileConnectionsDialog";
import ProfileResumesDialog from "./Components/ProfileResumesDialog";
import ProfilePostsSection from "./Components/ProfilePostsSection";
import ProfileSkeleton, {
  ProfileErrorState,
  ProfileHeaderSkeleton,
} from "./Components/ProfileSkeleton";
import RecruiterJobPostsSection from "./Components/RecruiterJobPostsSection";
import type {
  ApiEnvelope,
  ProfileDialogMode,
  ProfilePost,
  ProfilePostsData,
  ProfileUser,
  ProfileView,
  RecruiterJob,
} from "./types";
import { errorMessage, extractPosts, getEmployerId, jobsFromPayload } from "./utils";

const POST_LIMIT = 20;
const POST_PAGE = 1;

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthTokenStore((state) => state.user);
  const currentRole = useAuthTokenStore((state) => state.role);
  const { StartFunction } = useAuth();

  const profileId = id ?? currentUser?._id ?? "";

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);

  const [profileLoading, setProfileLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(false);

  const [profileError, setProfileError] = useState<string | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [jobsError, setJobsError] = useState<string | null>(null);

  const [view, setView] = useState<ProfileView>("posts");
  const [dialog, setDialog] = useState<ProfileDialogMode | null>(null);
  const [connections, setConnections] = useState<"followers" | "following" | null>(null);
  const [showResumes, setShowResumes] = useState(false);
  const [recruiterRequestPending, setRecruiterRequestPending] = useState(false);
  const [requestingRecruiter, setRequestingRecruiter] = useState(false);
  const [changingFollow, setChangingFollow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const isOwner = Boolean(profile && currentUser && profile._id === currentUser._id);
  const isRecruiter =
    profile?.role === "recruiter" || profile?.role === "employer" ||
    (isOwner && (currentRole === "recruiter" || currentRole === "employer"));

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (profileId !== currentUser?._id || currentUser?.role !== "candidate" || requestingRecruiter) return;
    const controller = new AbortController();
    function refreshRequest() {
      void axiosCall.get<ApiEnvelope<{ status: "pending" | "approved" | "rejected" | null }>>(
        "/api/recruiter-requests/mine", { signal: controller.signal },
      ).then(({ data }) => {
        if (controller.signal.aborted) return;
        setRecruiterRequestPending(data.data.status === "pending");
        if (data.data.status === "approved") void StartFunction();
      }).catch(() => undefined);
    }
    refreshRequest();
    window.addEventListener("focus", refreshRequest);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refreshRequest);
    };
  }, [StartFunction, currentUser?._id, currentUser?.role, profileId, requestingRecruiter]);

  useEffect(() => {
    if (!profileId) {
      queueMicrotask(() => {
        setProfileError("No profile was selected.");
        setProfileLoading(false);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setProfileLoading(true);
      setProfileError(null);
    });

    axiosCall
      .get<ApiEnvelope<ProfileUser>>(`/user/profile/${profileId}`)
      .then((response) => {
        if (!cancelled) setProfile(response.data.data);
      })
      .catch((error: unknown) => {
        if (!cancelled) setProfileError(errorMessage(error, "Could not load this profile."));
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profileId, reloadKey]);

  useEffect(() => {
    if (!profileId) {
      queueMicrotask(() => setPostsLoading(false));
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setPostsLoading(true);
      setPostsError(null);
    });

    // Uses the existing session-scoped posts route. userId is supplied for
    // forward compatibility; the current backend ignores unknown query params.
    axiosCall
      .get<ApiEnvelope<ProfilePostsData>>(`/user/post/${POST_LIMIT}/${POST_PAGE}`, {
        params: { limit: POST_LIMIT, page: POST_PAGE, userId: profileId },
      })
      .then((response) => {
        if (!cancelled) setPosts(extractPosts(response.data));
      })
      .catch((error: unknown) => {
        if (!cancelled) setPostsError(errorMessage(error, "Could not load posts."));
      })
      .finally(() => {
        if (!cancelled) setPostsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profileId, reloadKey]);

  useEffect(() => {
    if (!profileId || !isRecruiter || view !== "jobs") return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setJobsLoading(true);
      setJobsError(null);
    });

    // GET /post/jobs returns all open jobs; scope them to this recruiter locally.
    axiosCall
      .get<ApiEnvelope<RecruiterJob[]>>("/post/jobs")
      .then((response) => {
        if (cancelled) return;
        const allJobs = jobsFromPayload(response.data);
        setJobs(allJobs.filter((job) => getEmployerId(job) === profileId));
      })
      .catch((error: unknown) => {
        if (!cancelled) setJobsError(errorMessage(error, "Could not load job posts."));
      })
      .finally(() => {
        if (!cancelled) setJobsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profileId, isRecruiter, view, reloadKey]);

  const handleDialogSuccess = useCallback(
    (mode: ProfileDialogMode) => {
      setDialog(null);
      if (mode === "job") setView("jobs");
      reload();
    },
    [reload],
  );

  async function requestRecruiterAccess() {
    if (recruiterRequestPending || requestingRecruiter) return;
    setRequestingRecruiter(true);
    try {
      await axiosCall.post("/api/recruiter-requests");
      setRecruiterRequestPending(true);
      toast.success("Recruiter request submitted");
    } catch (failure) {
      toast.error(errorMessage(failure, "Could not submit a recruiter request."));
    } finally {
      setRequestingRecruiter(false);
    }
  }

  async function toggleFollow() {
    if (!currentUser || !profile || isOwner || changingFollow || profile._id !== profileId.toLowerCase()) return;

    const targetUserId = profile._id;
    const isFollowing = !profile.isFollowing;
    setChangingFollow(true);
    try {
      await axiosCall.post(isFollowing ? "/follower/follow" : "/follower/unfollow", { targetUserId });
      setProfile(previous => {
        if (previous?._id !== targetUserId || Boolean(previous.isFollowing) === isFollowing) return previous;
        return {
          ...previous,
          isFollowing,
          followersCount: Math.max(0, (previous.followersCount ?? 0) + (isFollowing ? 1 : -1)),
        };
      });
    } catch (failure) {
      if (isFollowing && isAxiosError(failure) && failure.response?.status === 409) {
        reload();
      } else {
        toast.error(errorMessage(failure, "Could not update your follow status."));
      }
    } finally {
      setChangingFollow(false);
    }
  }

  const postCount = posts.length > 0 ? posts.length : (profile?.postsCount ?? 0);

  return (
    <div className="min-h-screen font-sans text-zinc-300">
      <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        {profileLoading ? (
          <ProfileHeaderSkeleton />
        ) : profileError || !profile ? (
          <ProfileErrorState
            message={profileError ?? "This profile could not be found."}
            onRetry={reload}
          />
        ) : (
          <ProfileHeader profile={profile} postCount={postCount} onShowConnections={setConnections}>
            <ProfileActionBar
              isOwner={isOwner}
              isRecruiter={isRecruiter}
              isCandidate={(currentUser?.role ?? profile.role) === "candidate"}
              onEditProfile={() => navigate("/edit-profile")}
              onAddPost={() => setDialog("post")}
              onAddJobPost={() => setDialog("job")}
              onShowResumes={() => setShowResumes(true)}
              onRequestRecruiter={() => void requestRecruiterAccess()}
              recruiterRequestPending={recruiterRequestPending || requestingRecruiter}
              followAction={currentUser && !isOwner && profile._id === profileId.toLowerCase() ? {
                isFollowing: Boolean(profile.isFollowing),
                pending: changingFollow,
                onToggle: () => void toggleFollow(),
              } : undefined}
              onMessage={() => setDialog("message")}
            />
          </ProfileHeader>
        )}

        {isRecruiter && (
          <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-white/5 p-2 backdrop-blur-xl">
            <Button
              type="button"
              onClick={() => setView("posts")}
              aria-pressed={view === "posts"}
              className={`h-9 rounded-lg px-4 text-sm font-medium transition-all duration-300 ${
                view === "posts"
                  ? "border border-violet-400/25 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                  : "border border-transparent bg-transparent text-zinc-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-100"
              }`}
            >
              <FileText className="size-4" aria-hidden="true" />
              Posts
            </Button>
            <Button
              type="button"
              onClick={() => setView("jobs")}
              aria-pressed={view === "jobs"}
              className={`h-9 rounded-lg px-4 text-sm font-medium transition-all duration-300 ${
                view === "jobs"
                  ? "border border-violet-400/25 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                  : "border border-transparent bg-transparent text-zinc-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-100"
              }`}
            >
              <BriefcaseBusiness className="size-4" aria-hidden="true" />
              Job Posts
            </Button>
          </div>
        )}

        {profileLoading ? (
          <ProfileSkeleton />
        ) : view === "jobs" && isRecruiter ? (
          <RecruiterJobPostsSection
            jobs={jobs}
            isLoading={jobsLoading}
            error={jobsError}
            onRetry={reload}
            recruiterName={profile?.name ?? "This recruiter"}
          />
        ) : (
          <ProfilePostsSection
            posts={posts}
            author={profile ?? {
              _id: profileId,
              name: "Profile",
              role: "candidate",
            }}
            isOwner={isOwner}
            isLoading={postsLoading}
            error={postsError}
            onRetry={reload}
          />
        )}
      </div>

      {dialog && (
        <ProfileActionDialog
          mode={dialog}
          receiverId={profileId}
          receiverName={profile?.name}
          onClose={() => setDialog(null)}
          onSuccess={handleDialogSuccess}
        />
      )}
      {connections && profileId && (
        <ProfileConnectionsDialog key={`${profileId}:${connections}`} userId={profileId} mode={connections} onClose={() => setConnections(null)} />
      )}
      {showResumes && isOwner && profile?.role === "candidate" && (
        <ProfileResumesDialog onClose={() => setShowResumes(false)} />
      )}
    </div>
  );
}
