import { usePearStore } from "@/store/PearStore";
import { useSocketStore } from "@/store/SocketStore";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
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
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch((err) => {
        console.warn("Autoplay blocked, needs user interaction:", err);
      });
    }
  }, [stream]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}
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
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-400">
          <VideoOff size={28} />
          <span className="text-xs">Waiting for video…</span>
        </div>
      )}

      {stream && isVideoOff && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-neutral-900 text-neutral-400">
          <VideoOff size={28} />
          <span className="text-xs">Camera off</span>
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/60 rounded-full px-2 py-1">
        <span className="text-xs text-white">{label}</span>
        {isAudioMuted && <MicOff size={12} className="text-red-400" />}
      </div>
    </div>
  );
};

type MainView = "call" | "whiteboard";

const InterviewPage = () => {
  const socket = useSocketStore((state) => state.socket);
  const createOffer = usePearStore((state) => state.setOffer);
  const createAns = usePearStore((state) => state.createAnswer);
  const setRemoteAns = usePearStore((state) => state.setRemoteAns);
  const addLocalTracks = usePearStore((state) => state.addLocalTracks);
  const addIceCandidate = usePearStore((state) => state.addIceCandidate);
  const remoteStream = usePearStore((state) => state.remoteStream);
  const pear = usePearStore((state) => state.pear);

  const { roomId } = useParams<{ roomId: string }>();
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [remoteUserId, setRemoteUserId] = useState<string | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [mainView, setMainView] = useState<MainView>("call");

  const pendingCandidatesRef = useRef<RTCIceCandidate[]>([]);

  // ADDED: whiteboard sync refs
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const isApplyingRemoteRef = useRef(false);
  const throttleRef = useRef<{
    timer: ReturnType<typeof setTimeout> | null;
    pending: ExcalidrawElement[] | null;
  }>({ timer: null, pending: null });

  const handleNewUserJoined = useCallback(
    async (data: any) => {
      const { id } = data;
      setRemoteUserId(id);
      const offer = await createOffer();
      socket?.emit("join-videoCall", { id, offer });
    },
    [createOffer, socket],
  );

  const handleIncommingCall = useCallback(
    async (data: any) => {
      const { from, offer } = data;
      setRemoteUserId(from);
      const ans = await createAns(offer);
      if (!ans) return;
      socket?.emit("call-accepted", { Id: from, ans });
    },
    [createAns, socket],
  );

  const handlerCallAccepted = useCallback(
    async (data: any) => {
      const { ans } = data;
      await setRemoteAns(ans);
    },
    [setRemoteAns],
  );

  const handleIceCandidate = useCallback(
    async (data: any) => {
      const { candidate } = data;
      await addIceCandidate(candidate);
    },
    [addIceCandidate],
  );

  const getUserMediaStream = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
    setMyStream(stream);
    addLocalTracks(stream);
  }, [addLocalTracks]);

  useEffect(() => {
    getUserMediaStream();
  }, [getUserMediaStream]);

  useEffect(() => {
    if (socket && roomId && myStream) {
      socket.emit("join-room", { roomId });
    }
  }, [socket, roomId, myStream]);

  useEffect(() => {
    if (!pear) return;
    pear.onicecandidate = (event) => {
      if (!event.candidate) return;
      if (remoteUserId) {
        socket?.emit("ice-candidate", {
          id: remoteUserId,
          candidate: event.candidate,
        });
      } else {
        pendingCandidatesRef.current.push(event.candidate);
      }
    };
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
    if (!pear) return;
    pear.onnegotiationneeded = async () => {
      if (!remoteUserId) return;
      try {
        const offer = await createOffer();
        socket?.emit("join-videoCall", { id: remoteUserId, offer });
      } catch (err) {
        console.error("Renegotiation (onnegotiationneeded) failed:", err);
      }
    };
    return () => {
      pear.onnegotiationneeded = null;
    };
  }, [pear, remoteUserId, socket, createOffer]);

  // ADDED: ask the server for the current whiteboard state once in the room
  useEffect(() => {
    if (socket && roomId) {
      socket.emit("whiteboard-request-sync", { roomId });
    }
  }, [socket, roomId]);
  useEffect(() => {
    if (!socket) return;

    const applyRemote = (data: { elements: ExcalidrawElement[] }) => {
      isApplyingRemoteRef.current = true;
      excalidrawApiRef.current?.updateScene({ elements: data.elements });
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
    socket?.on("incomming-call", handleIncommingCall);
    socket?.on("call-accepted", handlerCallAccepted);
    socket?.on("ice-candidate", handleIceCandidate);
    return () => {
      socket?.off("user-joined", handleNewUserJoined);
      socket?.off("incomming-call", handleIncommingCall);
      socket?.off("call-accepted", handlerCallAccepted);
      socket?.off("ice-candidate", handleIceCandidate);
    };
  }, [
    handleNewUserJoined,
    handleIncommingCall,
    handlerCallAccepted,
    handleIceCandidate,
    socket,
  ]);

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
      if (!roomId) return;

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

  return (
    <div className="relative h-screen w-full bg-neutral-950 flex flex-col">
      <div className="relative flex-1 min-h-0">
        {mainView === "call" ? (
          <VideoTile stream={remoteStream} label="Remote" className="h-full" />
        ) : (
          <div className="h-full w-full">
            <Excalidraw
              excalidrawAPI={(api) => {
                excalidrawApiRef.current = api;
              }}
              onChange={handleWhiteboardChange}
            />
          </div>
        )}

        <div className="absolute top-4 right-4 flex flex-col gap-3 z-10">
          <div className="w-40 aspect-video rounded-lg overflow-hidden shadow-lg ring-1 ring-white/10">
            <VideoTile
              stream={myStream}
              muted
              isVideoOff={isVideoOff}
              isAudioMuted={isAudioMuted}
              label="You"
            />
          </div>

          {mainView === "whiteboard" && (
            <div className="w-40 aspect-video rounded-lg overflow-hidden shadow-lg ring-1 ring-white/10">
              <VideoTile stream={remoteStream} label="Remote" />
            </div>
          )}
        </div>

        <div className="absolute top-4 left-4 z-10">
          <button
            onClick={() =>
              setMainView((v) => (v === "call" ? "whiteboard" : "call"))
            }
            className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium bg-black/60 text-white hover:bg-black/80 backdrop-blur"
          >
            {mainView === "call" ? (
              <>
                <PencilRuler size={16} />
                Open Whiteboard
              </>
            ) : (
              <>
                <MonitorPlay size={16} />
                Back to Call
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 py-4 bg-neutral-900 border-t border-neutral-800">
        <button
          onClick={toggleMute}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            isAudioMuted
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-neutral-200 text-neutral-900 hover:bg-neutral-300"
          }`}
        >
          {isAudioMuted ? <MicOff size={16} /> : <Mic size={16} />}
          {isAudioMuted ? "Unmute" : "Mute"}
        </button>

        <button
          onClick={toggleVideo}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            isVideoOff
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-neutral-200 text-neutral-900 hover:bg-neutral-300"
          }`}
        >
          {isVideoOff ? <VideoOff size={16} /> : <Video size={16} />}
          {isVideoOff ? "Start Video" : "Stop Video"}
        </button>

        <button
          onClick={() => {
            myStream?.getTracks().forEach((track) => track.stop());
            setMyStream(null);
          }}
          className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium bg-red-600 text-white hover:bg-red-700"
        >
          <PhoneOff size={16} />
          End Call
        </button>
      </div>
    </div>
  );
};

export default InterviewPage;
