"use client";

import { useEffect, useRef, useState } from "react";

import type { CallStatus } from "../hooks/useWebRTC";

import { useCallRecovery } from "../hooks/useCallRecovery";

// ================= COMPONENT PROPS =================

interface VideoCallProps {

  localStream: MediaStream | null;

  remoteStream: MediaStream | null;

  callStatus: CallStatus;

  cameraEnabled: boolean;

  microphoneEnabled: boolean;

  remoteCameraEnabled?: boolean | null;

  remoteMicrophoneEnabled?: boolean | null;

  switchingDevice?: boolean;

  connected: boolean;

  error: string;

  localUserName: string;

  remoteUserName: string;

  disabled?: boolean;

  onStartCall: () => Promise<boolean>;

  onEndCall: () => void;

  onToggleCamera: () => void;

  onToggleMicrophone: () => void;

}

// ================= STATUS CONFIGURATION =================

const STATUS_CONFIG: Record<
  CallStatus,
  { label: string; color: string }
> = {

  IDLE: {
    label: "Not Connected",
    color: "bg-slate-500",
  },

  INITIALIZING: {
    label: "Accessing Camera",
    color: "bg-yellow-500",
  },

  WAITING: {
    label: "Waiting for Participant",
    color: "bg-yellow-500",
  },

  CONNECTING: {
    label: "Connecting",
    color: "bg-blue-500",
  },

  CONNECTED: {
    label: "Connected",
    color: "bg-green-500",
  },

  DISCONNECTED: {
    label: "Disconnected",
    color: "bg-orange-500",
  },

  ERROR: {
    label: "Connection Error",
    color: "bg-red-500",
  },

};

// ================= VIDEO CALL COMPONENT =================

export default function VideoCall({

  localStream,

  remoteStream,

  callStatus,

  cameraEnabled,

  microphoneEnabled,

  remoteCameraEnabled = null,

  remoteMicrophoneEnabled = null,

  switchingDevice = false,

  connected,

  error,

  localUserName,

  remoteUserName,

  disabled = false,

  onStartCall,

  onEndCall,

  onToggleCamera,

  onToggleMicrophone,

}: VideoCallProps) {

  // ================= VIDEO REFERENCES =================

  const localVideoRef =
    useRef<HTMLVideoElement | null>(null);

  const remoteVideoRef =
    useRef<HTMLVideoElement | null>(null);

  const [playbackBlocked, setPlaybackBlocked] =
    useState(false);

  const [remoteVideoAvailable, setRemoteVideoAvailable] =
    useState(false);

  const [localVideoAvailable, setLocalVideoAvailable] =
    useState(false);

  // ================= CALL RECOVERY =================

  const {

    online,

    recoveryStatus,

    recoveryError,

    isRecovering,

  } = useCallRecovery({

    callStatus,

    connected,

    localStream,

    onStartCall,

    onEndCall,

  });

  // ================= LOCAL VIDEO =================

  useEffect(() => {

    const video = localVideoRef.current;

    if (!video) return;

    video.srcObject = localStream;

    function updateLocalAvailability() {

      const available =
        localStream?.getVideoTracks().some(
          (track) =>
            track.readyState === "live" &&
            !track.muted &&
            track.enabled
        ) ?? false;

      setLocalVideoAvailable(available);

    }

    const tracks =
      localStream?.getVideoTracks() ?? [];

    tracks.forEach((track) => {

      track.addEventListener(
        "ended",
        updateLocalAvailability
      );

      track.addEventListener(
        "mute",
        updateLocalAvailability
      );

      track.addEventListener(
        "unmute",
        updateLocalAvailability
      );

    });

    updateLocalAvailability();

    if (localStream) {

      void video.play().catch(() => {});

    }

    return () => {

      tracks.forEach((track) => {

        track.removeEventListener(
          "ended",
          updateLocalAvailability
        );

        track.removeEventListener(
          "mute",
          updateLocalAvailability
        );

        track.removeEventListener(
          "unmute",
          updateLocalAvailability
        );

      });

      video.srcObject = null;

    };

  }, [localStream, cameraEnabled]);

  // ================= REMOTE VIDEO =================

  useEffect(() => {

    const video = remoteVideoRef.current;

    if (!video) return;

    let disposed = false;

    video.srcObject = remoteStream;

    setPlaybackBlocked(false);

    function updateVideoAvailability() {

      if (disposed) return;

      const available =
        remoteStream?.getVideoTracks().some(
          (track) =>
            track.readyState === "live" &&
            !track.muted
        ) ?? false;

      setRemoteVideoAvailable(available);

    }

    function playRemoteVideo() {

      if (!video || disposed) return;

      void video.play()

        .then(() => {

          if (!disposed) {

            setPlaybackBlocked(false);

          }

        })

        .catch(() => {

          if (!disposed) {

            setPlaybackBlocked(true);

          }

        });

    }

    const observedTracks =
      new Set<MediaStreamTrack>();

    function observeTracks() {

      remoteStream?.getTracks().forEach((track) => {

        if (observedTracks.has(track)) return;

        observedTracks.add(track);

        track.addEventListener(
          "mute",
          updateVideoAvailability
        );

        track.addEventListener(
          "unmute",
          updateVideoAvailability
        );

        track.addEventListener(
          "ended",
          updateVideoAvailability
        );

      });

      updateVideoAvailability();

      if (remoteStream?.getTracks().length) {

        playRemoteVideo();

      }

    }

    remoteStream?.addEventListener(
      "addtrack",
      observeTracks
    );

    remoteStream?.addEventListener(
      "removetrack",
      updateVideoAvailability
    );

    observeTracks();

    return () => {

      disposed = true;

      remoteStream?.removeEventListener(
        "addtrack",
        observeTracks
      );

      remoteStream?.removeEventListener(
        "removetrack",
        updateVideoAvailability
      );

      observedTracks.forEach((track) => {

        track.removeEventListener(
          "mute",
          updateVideoAvailability
        );

        track.removeEventListener(
          "unmute",
          updateVideoAvailability
        );

        track.removeEventListener(
          "ended",
          updateVideoAvailability
        );

      });

      video.srcObject = null;

    };

  }, [remoteStream]);

  // ================= MANUAL PLAYBACK =================

  async function enableRemotePlayback() {

    try {

      await remoteVideoRef.current?.play();

      setPlaybackBlocked(false);

    } catch {

      setPlaybackBlocked(true);

    }

  }

  // ================= CALL STATE =================

  const status = STATUS_CONFIG[callStatus];

  const callStarted =
    localStream !== null ||
    callStatus === "INITIALIZING";

  const canStartCall =
    connected &&
    online &&
    !disabled &&
    !callStarted;

  const controlsDisabled =
    disabled ||
    !localStream ||
    switchingDevice;

  const showLocalVideo =
    localStream !== null &&
    cameraEnabled &&
    localVideoAvailable;

  const showRemoteVideo =
    remoteStream !== null &&
    remoteVideoAvailable &&
    remoteCameraEnabled !== false;

  const remoteStatusKnown =
    connected &&
    callStatus === "CONNECTED";

  const canResetCall =
    callStarted &&
    recoveryStatus === "FAILED";

  // ================= COMPONENT UI =================

  return (

    <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

      {/* ================= HEADER ================= */}

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">

        <div>

          <h2 className="text-lg font-semibold text-white">

            Video Call

          </h2>

          <p className="text-sm text-slate-400">

            Private mentor-student meeting

          </p>

        </div>

        <div className="flex items-center gap-2 bg-slate-800 px-3 py-2 rounded-full">

          <span

            className={`w-2.5 h-2.5 rounded-full ${
              isRecovering
                ? "bg-yellow-500 animate-pulse"
                : status.color
            }`}

          />

          <span className="text-xs text-slate-200">

            {isRecovering
              ? callStatus === "CONNECTING"
                ? "Connecting..."
                : "Reconnecting..."
              : status.label}

          </span>

        </div>

      </div>

      {/* ================= NETWORK WARNING ================= */}

      {!online && (

        <div className="bg-red-500/10 border-b border-red-500/20 px-5 py-3 text-red-400 text-sm">

          ⚠ Internet connection lost. Check your network.

        </div>

      )}

      {/* ================= RECOVERY STATUS ================= */}

      {recoveryStatus === "RECONNECTING" && (

        <div

          role="status"

          className="bg-yellow-500/10 border-b border-yellow-500/20 px-5 py-3 text-yellow-400 text-sm"

        >

          {recoveryError}

        </div>

      )}

      {recoveryStatus === "RECOVERED" && (

        <div

          role="status"

          className="bg-green-500/10 border-b border-green-500/20 px-5 py-3 text-green-400 text-sm"

        >

          ✓ Connection restored successfully.

        </div>

      )}

      {recoveryStatus === "FAILED" && (

        <div

          role="alert"

          className="bg-red-500/10 border-b border-red-500/20 px-5 py-3 text-red-400 text-sm"

        >

          {recoveryError}

        </div>

      )}

      {/* ================= VIDEO PANELS ================= */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">

        {/* ================= LOCAL VIDEO ================= */}

        <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800">

          <video

            ref={localVideoRef}

            autoPlay

            playsInline

            muted

            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${
              showLocalVideo
                ? "opacity-100"
                : "opacity-0"
            }`}

          />

          {!showLocalVideo && (

            <div className="absolute inset-0 flex flex-col items-center justify-center">

              <div className="w-20 h-20 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-3xl font-bold">

                {localUserName.charAt(0).toUpperCase() || "Y"}

              </div>

              <p className="text-sm text-slate-400 mt-3">

                {!localStream

                  ? "Camera not started"

                  : !cameraEnabled

                    ? "Camera is off"

                    : "Camera unavailable"}

              </p>

            </div>

          )}

          {/* LOCAL CAMERA STATUS */}

          <div className="absolute top-3 right-3">

            <span

              className={`text-xs px-2 py-1 rounded-md ${
                showLocalVideo
                  ? "bg-green-600/80 text-white"
                  : "bg-slate-700/90 text-slate-200"
              }`}

            >

              {showLocalVideo

                ? "Camera On"

                : !localStream || !cameraEnabled

                  ? "Camera Off"

                  : "Camera Unavailable"}

            </span>

          </div>

          {/* LOCAL USER AND MICROPHONE */}

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">

            <span className="bg-black/60 text-white text-sm px-3 py-1.5 rounded-lg">

              {localUserName} (You)

            </span>

            <span

              className={`text-xs px-2 py-1 rounded-md ${
                localStream && microphoneEnabled
                  ? "bg-green-600/80 text-white"
                  : "bg-red-600/80 text-white"
              }`}

            >

              {localStream && microphoneEnabled

                ? "Mic On"

                : "Muted"}

            </span>

          </div>

        </div>

        {/* ================= REMOTE VIDEO ================= */}

        <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800">

          <video

            ref={remoteVideoRef}

            autoPlay

            playsInline

            className={`absolute inset-0 w-full h-full object-cover ${
              showRemoteVideo
                ? "opacity-100"
                : "opacity-0"
            }`}

          />

          {!showRemoteVideo && (

            <div className="absolute inset-0 flex flex-col items-center justify-center">

              <div className="w-20 h-20 rounded-full bg-emerald-600/20 text-emerald-400 flex items-center justify-center text-3xl font-bold">

                {remoteUserName.charAt(0).toUpperCase() || "P"}

              </div>

              <p className="text-sm text-slate-400 mt-3">

                {callStatus === "DISCONNECTED"

                  ? "Connection interrupted"

                  : remoteStatusKnown &&
                    remoteCameraEnabled === false

                    ? "Camera is off"

                    : callStatus === "CONNECTED"

                      ? "Remote video unavailable"

                      : "Waiting for participant"}

              </p>

            </div>

          )}

          {/* REMOTE CAMERA STATUS */}

          <div className="absolute top-3 right-3">

            <span

              className={`text-xs px-2 py-1 rounded-md ${
                !remoteStatusKnown ||
                remoteCameraEnabled === null

                  ? "bg-slate-700/90 text-slate-300"

                  : remoteCameraEnabled

                    ? "bg-green-600/80 text-white"

                    : "bg-red-600/80 text-white"
              }`}

            >

              {!remoteStatusKnown ||
              remoteCameraEnabled === null

                ? "Camera Unknown"

                : remoteCameraEnabled

                  ? "Camera On"

                  : "Camera Off"}

            </span>

          </div>

          {/* REMOTE USER AND MICROPHONE */}

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">

            <span className="bg-black/60 text-white text-sm px-3 py-1.5 rounded-lg">

              {remoteUserName}

            </span>

            <span

              className={`text-xs px-2 py-1 rounded-md ${
                !remoteStatusKnown ||
                remoteMicrophoneEnabled === null

                  ? "bg-slate-700/90 text-slate-300"

                  : remoteMicrophoneEnabled

                    ? "bg-green-600/80 text-white"

                    : "bg-red-600/80 text-white"
              }`}

            >

              {!remoteStatusKnown ||
              remoteMicrophoneEnabled === null

                ? "Mic Unknown"

                : remoteMicrophoneEnabled

                  ? "Mic On"

                  : "Muted"}

            </span>

          </div>

          {/* AUTOPLAY FALLBACK */}

          {playbackBlocked && (

            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">

              <button

                type="button"

                onClick={enableRemotePlayback}

                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm"

              >

                Enable Audio / Video

              </button>

            </div>

          )}

        </div>

      </div>

      {/* ================= ERROR MESSAGE ================= */}

      {error && (

        <div

          role="alert"

          className="mx-4 mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl"

        >

          {error}

        </div>

      )}

      {/* ================= SIGNALING WARNING ================= */}

      {!connected && online && (

        <div className="mx-4 mb-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-sm px-4 py-3 rounded-xl">

          Waiting for signaling server connection...

        </div>

      )}

      {/* ================= DEVICE SWITCHING ================= */}

      {switchingDevice && (

        <div

          role="status"

          className="mx-4 mb-4 bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-sm px-4 py-3 rounded-xl"

        >

          Switching media device. Please wait...

        </div>

      )}

      {/* ================= CALL CONTROLS ================= */}

      <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-5 border-t border-slate-800">

        {/* CAMERA BUTTON */}

        <button

          type="button"

          disabled={controlsDisabled}

          onClick={onToggleCamera}

          aria-pressed={cameraEnabled}

          className={`px-4 py-3 rounded-xl text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed ${
            cameraEnabled
              ? "bg-slate-700 hover:bg-slate-600 text-white"
              : "bg-red-500/20 hover:bg-red-500/30 text-red-400"
          }`}

        >

          {cameraEnabled
            ? "📹 Camera On"
            : "Camera Off"}

        </button>

        {/* MICROPHONE BUTTON */}

        <button

          type="button"

          disabled={controlsDisabled}

          onClick={onToggleMicrophone}

          aria-pressed={microphoneEnabled}

          className={`px-4 py-3 rounded-xl text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed ${
            microphoneEnabled
              ? "bg-slate-700 hover:bg-slate-600 text-white"
              : "bg-red-500/20 hover:bg-red-500/30 text-red-400"
          }`}

        >

          {microphoneEnabled
            ? "🎙️ Mic On"
            : "Mic Muted"}

        </button>

        {/* RESET FAILED CALL */}

        {canResetCall && (

          <button

            type="button"

            onClick={onEndCall}

            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-semibold transition"

          >

            ↻ Reset Call

          </button>

        )}

        {/* START / END CALL BUTTON */}

        {!callStarted ? (

          <button

            type="button"

            disabled={!canStartCall}

            onClick={() => {

              void onStartCall();

            }}

            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed"

          >

            Start Call

          </button>

        ) : (

          <button

            type="button"

            onClick={onEndCall}

            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl font-semibold transition"

          >

            End Call

          </button>

        )}

      </div>

      {/* ================= RECOVERY INSTRUCTIONS ================= */}

      {recoveryStatus === "FAILED" && (

        <p className="px-4 pb-4 text-center text-xs text-slate-400">

          Reset the failed call and ask both participants
          to press Start Call again.

        </p>

      )}

      {/* ================= FOOTER ================= */}

      <div className="text-center text-xs text-slate-500 pb-4">

        WebRTC Video & Audio Communication

      </div>

    </section>

  );

}