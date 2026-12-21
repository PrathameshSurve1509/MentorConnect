"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import type { CallStatus } from "./useWebRTC";

// ================= TYPES =================

export type RecoveryStatus =
  | "IDLE"
  | "RECONNECTING"
  | "RECOVERED"
  | "FAILED";

interface CallRecoveryOptions {

  callStatus: CallStatus;

  connected: boolean;

  localStream: MediaStream | null;

  onStartCall: () => Promise<boolean>;

  onEndCall: () => void;

}

// ================= CONFIGURATION =================

const RECOVERY_TIMEOUT = 20000;

const CONNECTION_TIMEOUT = 30000;

// ================= CALL RECOVERY HOOK =================

export function useCallRecovery({

  callStatus,

  connected,

  localStream,

  onStartCall,

  onEndCall,

}: CallRecoveryOptions) {

  // ================= STATE =================

  const [online, setOnline] = useState(true);

  const [recoveryStatus, setRecoveryStatus] =
    useState<RecoveryStatus>("IDLE");

  const [recoveryError, setRecoveryError] =
    useState("");

  const [retrying, setRetrying] =
    useState(false);

  // ================= REFERENCES =================

  const retryingRef = useRef(false);

  const mountedRef = useRef(false);

  const recoveringRef = useRef(false);

  const streamRef = useRef(localStream);

  const endCallRef = useRef(onEndCall);

  const startCallRef = useRef(onStartCall);

  // ================= UPDATE REFERENCES =================

  useEffect(() => {

    streamRef.current = localStream;

    endCallRef.current = onEndCall;

    startCallRef.current = onStartCall;

  }, [

    localStream,

    onEndCall,

    onStartCall,

  ]);

  // ================= COMPONENT LIFECYCLE =================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

    };

  }, []);

  // ================= NETWORK MONITORING =================

  useEffect(() => {

    function handleOnline() {

      setOnline(true);

    }

    function handleOffline() {

      setOnline(false);

    }

    const networkTimer = window.setTimeout(() => {

      setOnline(navigator.onLine);

    }, 0);

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
    );

    return () => {

      window.clearTimeout(networkTimer);

      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        handleOffline
      );

    };

  }, []);

  // ================= CONNECTION RECOVERY =================

  useEffect(() => {

    let timeoutTimer: number | undefined;

    const initializationTimer = window.setTimeout(() => {

      if (!localStream) {

        recoveringRef.current = false;

        setRecoveryStatus("IDLE");

        setRecoveryError("");

        return;

      }

      if (callStatus === "ERROR") {

        recoveringRef.current = false;

        setRecoveryStatus("FAILED");

        setRecoveryError(
          "Call connection failed. Both participants may need to restart the call."
        );

        return;

      }

      if (
        !online ||
        !connected ||
        callStatus === "DISCONNECTED"
      ) {

        recoveringRef.current = true;

        setRecoveryStatus("RECONNECTING");

        setRecoveryError(
          "Connection interrupted. Waiting for recovery..."
        );

        timeoutTimer = window.setTimeout(() => {

          setRecoveryStatus("FAILED");

          setRecoveryError(
            "Connection could not recover. Retry or end the call."
          );

        }, RECOVERY_TIMEOUT);

        return;

      }

      if (callStatus === "CONNECTED") {

        if (recoveringRef.current) {

          recoveringRef.current = false;

          setRecoveryStatus("RECOVERED");

        } else {

          setRecoveryStatus("IDLE");

        }

        setRecoveryError("");

        return;

      }

      if (callStatus === "CONNECTING") {

        setRecoveryStatus("RECONNECTING");

        setRecoveryError(
          "Establishing connection..."
        );

        timeoutTimer = window.setTimeout(() => {

          setRecoveryStatus("FAILED");

          setRecoveryError(
            "Connection timed out. Please retry the call."
          );

        }, CONNECTION_TIMEOUT);

        return;

      }

      setRecoveryStatus("IDLE");

      setRecoveryError("");

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      if (timeoutTimer !== undefined) {

        window.clearTimeout(timeoutTimer);

      }

    };

  }, [
    online,
    connected,
    callStatus,
    localStream,
  ]);

// ================= RETRY CALL =================

  const retryCall = useCallback(async () => {

    if (

      retryingRef.current ||

      !online ||

      !connected

    ) {

      return false;

    }

    retryingRef.current = true;

    setRetrying(true);

    setRecoveryStatus("RECONNECTING");

    setRecoveryError("");

    try {

      // Release the existing call resources.

      endCallRef.current();

      // Start a fresh WebRTC call.

      const started =
        await startCallRef.current();

      if (!mountedRef.current) {

        return false;

      }

      if (!started) {

        setRecoveryStatus("FAILED");

        setRecoveryError(
          "Unable to restart the call."
        );

        return false;

      }

      // A started call is not necessarily connected yet.

      setRecoveryStatus("IDLE");

      setRecoveryError("");

      return true;

    } catch {

      if (mountedRef.current) {

        setRecoveryStatus("FAILED");

        setRecoveryError(
          "Unable to recover the video call."
        );

      }

      return false;

    } finally {

      retryingRef.current = false;

      if (mountedRef.current) {

        setRetrying(false);

      }

    }

  }, [online, connected]);

  // ================= BROWSER PAGE CLEANUP =================

  useEffect(() => {

    function handlePageHide() {

      try {

        endCallRef.current();

      } finally {

        streamRef.current
          ?.getTracks()
          .forEach((track) => {

            track.stop();

          });

      }

    }

    window.addEventListener(
      "pagehide",
      handlePageHide
    );

    return () => {

      window.removeEventListener(
        "pagehide",
        handlePageHide
      );

    };

  }, []);

  // ================= RETURN HOOK DATA =================

  return {

    online,

    recoveryStatus,

    recoveryError,

    retrying,

    retryCall,

    canRetry:

      online &&

      connected &&

      !retrying &&

      recoveryStatus === "FAILED",

    isRecovering:

      recoveryStatus === "RECONNECTING",

  };

}