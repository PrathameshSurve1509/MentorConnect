"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

// ================= DEVICE TYPE =================

export interface MediaDevice {

  deviceId: string;

  label: string;

  kind: MediaDeviceKind;

}

// ================= MEDIA DEVICES HOOK =================

export function useMediaDevices() {

  // ================= STATE =================

  const [cameras, setCameras] =
    useState<MediaDevice[]>([]);

  const [microphones, setMicrophones] =
    useState<MediaDevice[]>([]);

  const [selectedCamera, setSelectedCamera] =
    useState("");

  const [selectedMicrophone, setSelectedMicrophone] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const requestRef = useRef(0);

  // ================= FETCH MEDIA DEVICES =================

  const refreshDevices = useCallback(async () => {

    const requestId = ++requestRef.current;

    setLoading(true);

    setError("");

    if (!navigator.mediaDevices?.enumerateDevices) {

      setError(
        "Media devices require HTTPS or localhost."
      );

      setLoading(false);

      return;

    }

    try {

      const devices =
        await navigator.mediaDevices.enumerateDevices();

      if (requestId !== requestRef.current) return;

      // ================= AVAILABLE CAMERAS =================

      const videoDevices = devices

        .filter(
          (device) => device.kind === "videoinput"
        )

        .map((device, index) => ({

          deviceId: device.deviceId,

          label:
            device.label || `Camera ${index + 1}`,

          kind: device.kind,

        }));

      // ================= AVAILABLE MICROPHONES =================

      const audioDevices = devices

        .filter(
          (device) => device.kind === "audioinput"
        )

        .map((device, index) => ({

          deviceId: device.deviceId,

          label:
            device.label || `Microphone ${index + 1}`,

          kind: device.kind,

        }));

      setCameras(videoDevices);

      setMicrophones(audioDevices);

      // ================= SELECT CAMERA =================

      setSelectedCamera((previous) => {

        const exists = videoDevices.some(
          (device) => device.deviceId === previous
        );

        if (exists) return previous;

        return videoDevices[0]?.deviceId || "";

      });

      // ================= SELECT MICROPHONE =================

      setSelectedMicrophone((previous) => {

        const exists = audioDevices.some(
          (device) => device.deviceId === previous
        );

        if (exists) return previous;

        return audioDevices[0]?.deviceId || "";

      });

    } catch {

      if (requestId !== requestRef.current) return;

      setError(
        "Unable to retrieve available media devices."
      );

    } finally {

      if (requestId === requestRef.current) {

        setLoading(false);

      }

    }

  }, []);

  // ================= DEVICE CHANGE LISTENER =================

  useEffect(() => {

    const requestTracker = requestRef;

    const mediaDevices = navigator.mediaDevices;

    const initializationTimer = window.setTimeout(() => {

      void refreshDevices();

    }, 0);

    function handleDeviceChange() {

      void refreshDevices();

    }

    mediaDevices?.addEventListener(
      "devicechange",
      handleDeviceChange
    );

    return () => {

      window.clearTimeout(initializationTimer);

      // Invalidate pending device requests.

      requestTracker.current++;

      mediaDevices?.removeEventListener(
        "devicechange",
        handleDeviceChange
      );

    };

  }, [refreshDevices]);

// ================= SELECT CAMERA =================

  const selectCamera = useCallback(

    (deviceId: string) => {

      if (
        cameras.some(
          (device) => device.deviceId === deviceId
        )
      ) {

        setSelectedCamera(deviceId);

      }

    },

    [cameras]

  );

  // ================= SELECT MICROPHONE =================

  const selectMicrophone = useCallback(

    (deviceId: string) => {

      if (
        microphones.some(
          (device) => device.deviceId === deviceId
        )
      ) {

        setSelectedMicrophone(deviceId);

      }

    },

    [microphones]

  );

  // ================= RETURN HOOK DATA =================

  return {

    cameras,

    microphones,

    selectedCamera,

    selectedMicrophone,

    loading,

    error,

    selectCamera,

    selectMicrophone,

    refreshDevices,

    hasCamera: cameras.length > 0,

    hasMicrophone: microphones.length > 0,

  };

}