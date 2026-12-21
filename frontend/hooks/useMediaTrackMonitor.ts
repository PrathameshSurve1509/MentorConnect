"use client";

import { useEffect, useState } from "react";

// ================= TYPES =================

export type MediaTrackStatus =
  | "UNAVAILABLE"
  | "ACTIVE"
  | "MUTED"
  | "INTERRUPTED"
  | "ENDED";

interface MediaTrackMonitorOptions {

  stream: MediaStream | null;

  cameraEnabled: boolean;

  microphoneEnabled: boolean;

}

// ================= MEDIA TRACK MONITOR =================

export function useMediaTrackMonitor({

  stream,

  cameraEnabled,

  microphoneEnabled,

}: MediaTrackMonitorOptions) {

  const [cameraStatus, setCameraStatus] =
    useState<MediaTrackStatus>("UNAVAILABLE");

  const [microphoneStatus, setMicrophoneStatus] =
    useState<MediaTrackStatus>("UNAVAILABLE");

  const [deviceError, setDeviceError] =
    useState("");

  // ================= MONITOR MEDIA TRACKS =================

  useEffect(() => {

    if (!stream) {

      const resetTimer = window.setTimeout(() => {

        setCameraStatus("UNAVAILABLE");

        setMicrophoneStatus("UNAVAILABLE");

        setDeviceError("");

      }, 0);

      return () => {

        window.clearTimeout(resetTimer);

      };

    }

    // ================= GET TRACK STATUS =================

    function getTrackStatus(

      track: MediaStreamTrack | undefined,

      enabled: boolean

    ): MediaTrackStatus {

      if (!track) {

        return "UNAVAILABLE";

      }

      if (track.readyState === "ended") {

        return "ENDED";

      }

      if (!enabled || !track.enabled) {

        return "MUTED";

      }

      if (track.muted) {

        return "INTERRUPTED";

      }

      return "ACTIVE";

    }

    // ================= UPDATE DEVICE STATUS =================

    function updateStatus() {

      const videoTrack =
        stream?.getVideoTracks()[0];

      const audioTrack =
        stream?.getAudioTracks()[0];

      const videoStatus = getTrackStatus(
        videoTrack,
        cameraEnabled
      );

      const audioStatus = getTrackStatus(
        audioTrack,
        microphoneEnabled
      );

      setCameraStatus(videoStatus);

      setMicrophoneStatus(audioStatus);

      const errors: string[] = [];

      if (videoStatus === "ENDED") {

        errors.push(
          "Camera disconnected. Select another camera."
        );

      } else if (videoStatus === "UNAVAILABLE") {

        errors.push(
          "Camera unavailable."
        );

      } else if (videoStatus === "INTERRUPTED") {

        errors.push(
          "Camera temporarily interrupted."
        );

      }

      if (audioStatus === "ENDED") {

        errors.push(
          "Microphone disconnected. Select another microphone."
        );

      } else if (audioStatus === "UNAVAILABLE") {

        errors.push(
          "Microphone unavailable."
        );

      } else if (audioStatus === "INTERRUPTED") {

        errors.push(
          "Microphone temporarily interrupted."
        );

      }

      setDeviceError(errors.join(" "));

    }

    // ================= TRACK EVENT LISTENERS =================

    const tracks = new Set<MediaStreamTrack>();

    function attachTrack(track: MediaStreamTrack) {

      if (tracks.has(track)) return;

      tracks.add(track);

      track.addEventListener(
        "ended",
        updateStatus
      );

      track.addEventListener(
        "mute",
        updateStatus
      );

      track.addEventListener(
        "unmute",
        updateStatus
      );

    }

    function detachTrack(track: MediaStreamTrack) {

      track.removeEventListener(
        "ended",
        updateStatus
      );

      track.removeEventListener(
        "mute",
        updateStatus
      );

      track.removeEventListener(
        "unmute",
        updateStatus
      );

      tracks.delete(track);

    }

    stream.getTracks().forEach(attachTrack);

    // ================= STREAM CHANGES =================

    function handleTrackAdded(event: MediaStreamTrackEvent) {

      attachTrack(event.track);

      updateStatus();

    }

    function handleTrackRemoved(event: MediaStreamTrackEvent) {

      detachTrack(event.track);

      updateStatus();

    }

    stream.addEventListener(
      "addtrack",
      handleTrackAdded
    );

    stream.addEventListener(
      "removetrack",
      handleTrackRemoved
    );

    // ================= INITIAL STATUS =================

    const initializationTimer = window.setTimeout(
      updateStatus,
      0
    );

    // Detect changes that do not trigger track events.

    const timer = window.setInterval(
      updateStatus,
      1000
    );

    // ================= CLEANUP =================

    return () => {

      window.clearTimeout(initializationTimer);

      window.clearInterval(timer);

      tracks.forEach(detachTrack);

      stream.removeEventListener(
        "addtrack",
        handleTrackAdded
      );

      stream.removeEventListener(
        "removetrack",
        handleTrackRemoved
      );

    };

  }, [

    stream,

    cameraEnabled,

    microphoneEnabled,

  ]);

  // ================= DEVICE RECOVERY STATUS =================

  const cameraNeedsRecovery =
    stream !== null &&
    (
      cameraStatus === "ENDED" ||
      cameraStatus === "UNAVAILABLE"
    );

  const microphoneNeedsRecovery =
    stream !== null &&
    (
      microphoneStatus === "ENDED" ||
      microphoneStatus === "UNAVAILABLE"
    );

  // ================= RETURN HOOK DATA =================

  return {

    cameraStatus,

    microphoneStatus,

    deviceError,

    cameraNeedsRecovery,

    microphoneNeedsRecovery,

    hasDeviceError: deviceError.length > 0,

  };

}
