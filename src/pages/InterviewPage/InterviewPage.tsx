import { usePearStore } from "@/store/PearStore";
import { useSocketStore } from "@/store/SocketStore";
import { useAuthTokenStore } from "@/store/AuthStore";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { errorMessage } from "../Profile/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  PencilRuler,
  MonitorPlay,
  Waypoints,
} from "lucide-react";

const VideoTile = ({
  stream,
  muted,
  isVideoOff,
  isAudioMuted,
  label,
  className = "",
}: {
  stream: MediaStream | null;
  muted?: boolean;
  isVideoOff?: boolean;
  isAudioMuted?: boolean;
  label: string;
  className?: string;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (video && stream) {
      video.srcObject = stream;
      video.play().catch((err) => {
        console.warn("Autoplay blocked, needs user interaction:", err);
      });
      return () => { video.srcObject = null; };
    }
  }, [stream]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#12121A] ${className}`}
    >
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className="w-full h-full object-cover"
          style={{ visibility: isVideoOff ? "hidden" : "visible" }}
        />
      ) : null}

      {!stream && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-400">
          <VideoOff size={28} />
          <span className="text-xs">Waiting for video…</span>
        </div>
      )}

      {stream && isVideoOff && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#12121A] text-zinc-400">
          <VideoOff size={28} />
          <span className="text-xs">Camera off</span>
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0A0F]/85 px-2.5 py-1 backdrop-blur">
        <span className="text-xs text-white">{label}</span>
        {isAudioMuted && <MicOff size={12} className="text-red-400" />}
      </div>
    </div>
  );
};

type MainView = "call" | "whiteboard";

function InterviewAccess({ roomId }: { roomId: string }) {
  const role = useAuthTokenStore((state) => state.user?.role);
  const [access, setAccess] = useState<{ granted: boolean; error?: string }>({ granted: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get(`/api/applications/${encodeURIComponent(roomId)}/interview/access`, {
      signal: controller.signal,
    }).then(() => {
      if (!controller.signal.aborted) setAccess({ granted: true });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setAccess({ granted: false, error: errorMessage(error, "Could not verify interview access.") });
      }
    });
    return () => controller.abort();
  }, [roomId, attempt]);

  const denyAccess = useCallback((message: string) => {
    setAccess({ granted: false, error: message });
  }, []);

  if (access.granted) return <InterviewRoom roomId={roomId} onAccessDenied={denyAccess} />;

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 text-foreground">
      <section className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">Interview room</h1>
        {access.error ? (
          <>
            <p role="alert" className="text-sm text-muted-foreground">{access.error}</p>
            <Button type="button" className="min-h-11 self-start" onClick={() => {
              setAccess({ granted: false });
              setAttempt((value) => value + 1);
            }}>Try again</Button>
            <NavLink className="self-start rounded-sm text-sm text-primary underline underline-offset-4 focus-visible:outline-2"
              to={role === "candidate" ? "/my-applications" : "/job-applications"}>Back to applications</NavLink>
          </>
        ) : <p role="status" className="text-sm text-muted-foreground">Checking interview access…</p>}
      </section>
    </main>
  );
}

const InterviewRoom = ({ roomId, onAccessDenied }: {
  roomId: string;
  onAccessDenied: (message: string) => void;
}) => {
  const navigate = useNavigate();
  const socket = useSocketStore((state) => state.socket);
  const connected = useSocketStore((state) => state.connected);
  const setSocket = useSocketStore((state) => state.setSocket);
  const user = useAuthTokenStore((state) => state.user);
  const createOffer = usePearStore((state) => state.setOffer);
  const createAns = usePearStore((state) => state.createAnswer);
  const setRemoteAns = usePearStore((state) => state.setRemoteAns);
  const addLocalTracks = usePearStore((state) => state.addLocalTracks);
  const addIceCandidate = usePearStore((state) => state.addIceCandidate);
  const remoteStream = usePearStore((state) => state.remoteStream);
  const pear = usePearStore((state) => state.pear);

  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [remoteUserId, setRemoteUserId] = useState<string | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [mainView, setMainView] = useState<MainView>("call");

  const [mediaError, setMediaError] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const joinedSocketRef = useRef<typeof socket>(null);
  const endedRef = useRef(false);
  const pendingCandidatesRef = useRef<RTCIceCandidate[]>([]);

  // ADDED: whiteboard sync refs
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const isApplyingRemoteRef = useRef(false);
  const throttleRef = useRef<{
    timer: ReturnType<typeof setTimeout> | null;
    pending: ExcalidrawElement[] | null;
  }>({ timer: null, pending: null });

  const stopCall = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    pendingCandidatesRef.current = [];
    const throttle = throttleRef.current;
    if (throttle.timer !== null) clearTimeout(throttle.timer);
    throttle.timer = null;
    throttle.pending = null;
    usePearStore.getState().resetPear();

    // Disconnecting removes the socket from its Socket.IO room.
    // The home layout reconnects when it loads the session.
    const socketStore = useSocketStore.getState();
    if (joinedSocketRef.current && joinedSocketRef.current === socketStore.socket) {
      socketStore.disconnectSocket();
    }
    joinedSocketRef.current = null;
  }, []);

  const endCall = () => {
    stopCall();
    navigate("/", { replace: true });
  };

  const handleNewUserJoined = useCallback(
    async ({ id }: { id: string }) => {
      if (endedRef.current || !localStreamRef.current) return;
      setRemoteUserId(id);
      try {
        const offer = await createOffer();
        if (!endedRef.current) socket?.emit("join-videoCall", { id, offer });
      } catch (error) {
        if (!endedRef.current) console.error("Failed to create call offer", error);
      }
    },
    [createOffer, socket],
  );

  const handleIncomingCall = useCallback(
    async ({ from, offer }: { from: string; offer: RTCSessionDescriptionInit }) => {
      if (endedRef.current || !localStreamRef.current) return;
      setRemoteUserId(from);
      try {
        const ans = await createAns(offer);
        if (ans && !endedRef.current) socket?.emit("call-accepted", { Id: from, ans });
      } catch (error) {
        if (!endedRef.current) console.error("Failed to answer call", error);
      }
    },
    [createAns, socket],
  );

  const handleCallAccepted = useCallback(
    async ({ ans }: { ans: RTCSessionDescriptionInit }) => {
      if (endedRef.current || !localStreamRef.current) return;
      try {
        await setRemoteAns(ans);
      } catch (error) {
        if (!endedRef.current) console.error("Failed to accept call answer", error);
      }
    },
    [setRemoteAns],
  );

  const handleIceCandidate = useCallback(
    ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      if (!endedRef.current && localStreamRef.current) void addIceCandidate(candidate);
    },
    [addIceCandidate],
  );

  useEffect(() => {
    let cancelled = false;
    endedRef.current = false;

    async function startMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (cancelled || endedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        addLocalTracks(stream);
        setMyStream(stream);
      } catch {
        if (!cancelled && !endedRef.current) {
          stopCall();
          setMediaError(true);
        }
      }
    }

    void startMedia();
    return () => {
      cancelled = true;
      stopCall();
    };
  }, [addLocalTracks, stopCall]);

  useEffect(() => {
    if (!pear) return;
    const handleLocalIceCandidate = (event: RTCPeerConnectionIceEvent) => {
      if (endedRef.current || !event.candidate) return;
      if (remoteUserId) {
        socket?.emit("ice-candidate", {
          id: remoteUserId,
          candidate: event.candidate,
        });
      } else {
        pendingCandidatesRef.current.push(event.candidate);
      }
    };
    pear.addEventListener("icecandidate", handleLocalIceCandidate);
    return () => pear.removeEventListener("icecandidate", handleLocalIceCandidate);
  }, [pear, socket, remoteUserId]);

  useEffect(() => {
    if (remoteUserId && pendingCandidatesRef.current.length) {
      pendingCandidatesRef.current.forEach((candidate) => {
        socket?.emit("ice-candidate", { id: remoteUserId, candidate });
      });
      pendingCandidatesRef.current = [];
    }
  }, [remoteUserId, socket]);

  useEffect(() => {
    if (!socket) return;

    const applyRemote = (data: { elements: ExcalidrawElement[] }) => {
      if (!excalidrawApiRef.current || endedRef.current) return;
      isApplyingRemoteRef.current = true;
      excalidrawApiRef.current.updateScene({ elements: data.elements });
    };

    socket.on("whiteboard-update", applyRemote);
    socket.on("whiteboard-sync", applyRemote);

    return () => {
      socket.off("whiteboard-update", applyRemote);
      socket.off("whiteboard-sync", applyRemote);
    };
  }, [socket]);

  useEffect(() => {
    socket?.on("user-joined", handleNewUserJoined);
    socket?.on("incomming-call", handleIncomingCall);
    socket?.on("call-accepted", handleCallAccepted);
    socket?.on("ice-candidate", handleIceCandidate);
    return () => {
      socket?.off("user-joined", handleNewUserJoined);
      socket?.off("incomming-call", handleIncomingCall);
      socket?.off("call-accepted", handleCallAccepted);
      socket?.off("ice-candidate", handleIceCandidate);
    };
  }, [
    handleNewUserJoined,
    handleIncomingCall,
    handleCallAccepted,
    handleIceCandidate,
    socket,
  ]);

  useEffect(() => {
    if (user) setSocket(user.role, user._id);
  }, [setSocket, user]);

  useEffect(() => {
    if (socket && connected && myStream && !endedRef.current) {
      const handleDenied = ({ message }: { message: string }) => onAccessDenied(message);
      const syncWhiteboard = () => {
        if (excalidrawApiRef.current) socket.emit("whiteboard-request-sync", { roomId });
      };
      socket.on("interview-access-denied", handleDenied);
      socket.on("joined-room", syncWhiteboard);
      joinedSocketRef.current = socket;
      socket.emit("join-room", { roomId });
      return () => {
        socket.off("interview-access-denied", handleDenied);
        socket.off("joined-room", syncWhiteboard);
      };
    }
  }, [socket, connected, roomId, myStream, onAccessDenied]);

  const toggleMute = useCallback(() => {
    if (!myStream) return;
    const nextMuted = !isAudioMuted;
    myStream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsAudioMuted(nextMuted);
  }, [myStream, isAudioMuted]);

  const toggleVideo = useCallback(() => {
    if (!myStream) return;
    const nextOff = !isVideoOff;
    myStream.getVideoTracks().forEach((track) => {
      track.enabled = !nextOff;
    });
    setIsVideoOff(nextOff);
  }, [myStream, isVideoOff]);

  // ADDED: throttled emit of local whiteboard changes
  const handleWhiteboardChange = useCallback(
    (elements: readonly ExcalidrawElement[]) => {
      if (isApplyingRemoteRef.current) {
        isApplyingRemoteRef.current = false; // don't echo back what we just applied
        return;
      }
      if (!roomId || endedRef.current) return;

      const state = throttleRef.current;
      state.pending = elements as ExcalidrawElement[];

      if (state.timer) return;
      state.timer = setTimeout(() => {
        if (state.pending) {
          socket?.emit("whiteboard-update", {
            roomId,
            elements: state.pending,
          });
        }
        state.timer = null;
        state.pending = null;
      }, 80); // ~12 updates/sec
    },
    [socket, roomId],
  );

  const controlClass = "flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:opacity-50 sm:px-4";
  const standardControl = "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10";
  const offControl = "border-violet-400/30 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25";

  return (
    <main className="flex h-dvh flex-col gap-3 bg-[#0A0A0F] p-3 font-sans text-zinc-100 sm:gap-4 sm:p-5">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg border border-violet-400/25 bg-violet-500/15 text-violet-300">
            <Waypoints aria-hidden="true" className="size-5" />
          </span>
          <h1 className="font-semibold">Interview room</h1>
        </div>
        <button
          type="button"
          onClick={() => setMainView((view) => view === "call" ? "whiteboard" : "call")}
          className={`${controlClass} ${standardControl}`}
        >
          {mainView === "call" ? <PencilRuler aria-hidden="true" size={16} /> : <MonitorPlay aria-hidden="true" size={16} />}
          {mainView === "call" ? "Whiteboard" : "Back to call"}
        </button>
      </header>

      {mediaError && (
        <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          Camera and microphone could not be started. Check your browser permissions.
        </p>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-white/10 bg-[#12121A]">
        {mainView === "call" ? (
          <VideoTile stream={remoteStream} label="Participant" />
        ) : (
          <Excalidraw
            theme="dark"
            excalidrawAPI={(api) => {
              excalidrawApiRef.current = api;
              if (!api || !roomId || endedRef.current) return;
              socket?.emit("whiteboard-request-sync", { roomId });
            }}
            onChange={handleWhiteboardChange}
          />
        )}

        <div className="absolute right-3 bottom-3 z-10 flex gap-2 sm:right-4 sm:bottom-4 sm:gap-3">
          <div className="aspect-video w-28 overflow-hidden rounded-lg border border-white/15 shadow-lg shadow-black/40 sm:w-44">
            <VideoTile stream={myStream} muted isVideoOff={isVideoOff} isAudioMuted={isAudioMuted} label="You" />
          </div>
          {mainView === "whiteboard" && (
            <div className="aspect-video w-28 overflow-hidden rounded-lg border border-white/15 shadow-lg shadow-black/40 sm:w-44">
              <VideoTile stream={remoteStream} label="Participant" />
            </div>
          )}
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5 sm:gap-3">
        <button type="button" onClick={toggleMute} disabled={!myStream} className={`${controlClass} ${isAudioMuted ? offControl : standardControl}`}>
          {isAudioMuted ? <MicOff aria-hidden="true" size={16} /> : <Mic aria-hidden="true" size={16} />}
          {isAudioMuted ? "Unmute" : "Mute"}
        </button>
        <button type="button" onClick={toggleVideo} disabled={!myStream} className={`${controlClass} ${isVideoOff ? offControl : standardControl}`}>
          {isVideoOff ? <VideoOff aria-hidden="true" size={16} /> : <Video aria-hidden="true" size={16} />}
          {isVideoOff ? "Start video" : "Stop video"}
        </button>
        <button type="button" onClick={endCall} className={`${controlClass} border-red-400/20 bg-red-600 text-white hover:bg-red-500`}>
          <PhoneOff aria-hidden="true" size={16} />
          End call
        </button>
      </footer>
    </main>
  );
};

export default function InterviewPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  return <InterviewAccess key={roomId} roomId={roomId} />;
}
