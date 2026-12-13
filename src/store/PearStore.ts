import { create } from "zustand";
import { devtools } from "zustand/middleware";

interface PearState {
  pear: RTCPeerConnection | null;
  remoteStream: MediaStream | null;
  getPear: () => RTCPeerConnection;
  addLocalTracks: (stream: MediaStream) => void;
  setOffer: () => Promise<RTCSessionDescriptionInit>;
  createAnswer: (
    offer: RTCSessionDescriptionInit,
  ) => Promise<RTCSessionDescriptionInit | undefined>;
  setRemoteAns: (ans: RTCSessionDescriptionInit) => Promise<void>;
  addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
  resetPear: () => void; // ADDED: lets you tear down and start a fresh connection (e.g. on call end)
}

const rtcConfig: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};
const pendingRemoteCandidates: RTCIceCandidateInit[] = [];

async function applyIceCandidate(peer: RTCPeerConnection, candidate: RTCIceCandidateInit) {
  try {
    await peer.addIceCandidate(candidate);
  } catch (error) {
    if (peer.signalingState !== "closed") console.error("Failed to add ICE candidate", error);
  }
}

async function flushRemoteCandidates(peer: RTCPeerConnection) {
  if (peer.signalingState === "closed") return;
  await Promise.all(pendingRemoteCandidates.splice(0).map(candidate => applyIceCandidate(peer, candidate)));
}

export const usePearStore = create<PearState>()(
  devtools(
    (set, get) => ({
      pear: null,
      remoteStream: null,

      getPear: () => {
        const current = get().pear;
        if (current) return current;

        const newPear = new RTCPeerConnection(rtcConfig);

        // Remote tracks land here — single source of truth.
        newPear.ontrack = (event) => {
          set({ remoteStream: event.streams[0] }, false, "pear/ontrack");
        };

        set({ pear: newPear }, false, "pear/create");
        return newPear;
      },

      addLocalTracks: (stream) => {
        const curr = get().getPear();
        stream.getTracks().forEach((track) => curr.addTrack(track, stream));
      },

      setOffer: async () => {
        const curr = get().getPear();
        const offer = await curr.createOffer();
        await curr.setLocalDescription(offer);
        return offer;
      },

      createAnswer: async (offer) => {
        const curr = get().getPear();
        // Guard against InvalidStateError from duplicate/late "incomming-call" events
        if (
          curr.signalingState !== "stable" &&
          curr.signalingState !== "have-remote-offer"
        ) {
          console.warn(
            "Skipping createAnswer, bad signalingState:",
            curr.signalingState,
          );
          return undefined;
        }
        await curr.setRemoteDescription(offer);
        await flushRemoteCandidates(curr);
        const ans = await curr.createAnswer();
        await curr.setLocalDescription(ans);
        return ans;
      },

      setRemoteAns: async (ans) => {
        const curr = get().getPear();
        if (curr.signalingState !== "have-local-offer") {
          console.warn(
            "Skipping setRemoteAns, bad signalingState:",
            curr.signalingState,
          );
          return;
        }
        await curr.setRemoteDescription(ans);
        await flushRemoteCandidates(curr);
      },

      addIceCandidate: async (candidate) => {
        const curr = get().getPear();
        if (!curr.remoteDescription) {
          pendingRemoteCandidates.push(candidate);
          return;
        }
        await applyIceCandidate(curr, candidate);
      },

      resetPear: () => {
        pendingRemoteCandidates.length = 0;
        const { pear, remoteStream } = get();
        if (pear) {
          pear.ontrack = null;
          pear.onicecandidate = null;
          pear.onnegotiationneeded = null;
          pear.close();
        }
        remoteStream?.getTracks().forEach((track) => track.stop());
        set({ pear: null, remoteStream: null }, false, "pear/reset");
      },
    }),
    { name: "pear-store" },
  ),
);
