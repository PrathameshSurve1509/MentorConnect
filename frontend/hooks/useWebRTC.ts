"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import {
  WEBRTC_CONFIG,
  MEDIA_CONSTRAINTS,
} from "../lib/webrtcConfig";

// ================= TYPES =================

export type CallStatus =
  | "IDLE"
  | "INITIALIZING"
  | "WAITING"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "ERROR";

export type SignalType =
  | "READY"
  | "OFFER"
  | "ANSWER"
  | "ICE_CANDIDATE"
  | "HANGUP"
  | "MEDIA_STATUS";

export interface WebRTCSignal {
  type: SignalType;
  payload: Record<string, unknown>;
  senderId?: number;
}

interface WebRTCOptions {
  sessionId: number | null;
  currentUserId: number | null;
  currentUserRole: "MENTOR" | "STUDENT" | null;
  connected: boolean;

  sendMessage: (
    channel: "signal",
    payload: WebRTCSignal
  ) => boolean;
}

// ================= WEBRTC HOOK =================

export function useWebRTC({
  sessionId,
  currentUserId,
  currentUserRole,
  connected,
  sendMessage,
}: WebRTCOptions) {

  // ================= REFERENCES =================

  const localStreamRef =
    useRef<MediaStream | null>(null);

  const remoteStreamRef =
    useRef<MediaStream | null>(null);

  const peerConnectionRef =
    useRef<RTCPeerConnection | null>(null);

  const pendingCandidatesRef =
    useRef<RTCIceCandidateInit[]>([]);

  const mediaRequestRef = useRef(0);

  const initializingRef = useRef(false);

  const switchingDeviceRef = useRef(false);

  const makingOfferRef = useRef(false);

  const callActiveRef = useRef(false);

  const connectedRef = useRef(connected);

  const sendMessageRef = useRef(sendMessage);

  const signalQueueRef =
    useRef<Promise<void>>(Promise.resolve());

  // ================= STATE =================

  const [localStream, setLocalStream] =
    useState<MediaStream | null>(null);

  const [remoteStream, setRemoteStream] =
    useState<MediaStream | null>(null);

  const [callStatus, setCallStatus] =
    useState<CallStatus>("IDLE");

  const [error, setError] = useState("");

  const [cameraEnabled, setCameraEnabled] =
    useState(false);

  const [microphoneEnabled, setMicrophoneEnabled] =
    useState(false);

  const [switchingDevice, setSwitchingDevice] =
    useState(false);

  // ================= REMOTE MEDIA STATE =================

  const [remoteCameraEnabled, setRemoteCameraEnabled] =
    useState<boolean | null>(null);

  const [
    remoteMicrophoneEnabled,
    setRemoteMicrophoneEnabled,
  ] = useState<boolean | null>(null);

  // ================= UPDATE REFERENCES =================

  useEffect(() => {

    connectedRef.current = connected;

    sendMessageRef.current = sendMessage;

  }, [connected, sendMessage]);

  // ================= SEND SIGNAL =================

  const sendSignal = useCallback(
    (
      type: SignalType,
      payload: Record<string, unknown> = {}
    ): boolean => {

      if (!connectedRef.current) {
        return false;
      }

      const sent = sendMessageRef.current(
        "signal",
        {
          type,
          payload,
        }
      );

      if (!sent) {
        setError("Unable to send WebRTC signal.");
      }

      return sent;

    },
    []
  );

  // ================= BROADCAST MEDIA STATUS =================

  const broadcastMediaStatus = useCallback(() => {

    if (
      !callActiveRef.current ||
      !connectedRef.current
    ) return;

    const stream = localStreamRef.current;

    if (!stream) return;

    const videoActive = stream
      .getVideoTracks()
      .some(
        (track) =>
          track.enabled &&
          track.readyState === "live" &&
          !track.muted
      );

    const audioActive = stream
      .getAudioTracks()
      .some(
        (track) =>
          track.enabled &&
          track.readyState === "live" &&
          !track.muted
      );

    sendSignal("MEDIA_STATUS", {

      cameraEnabled: videoActive,

      microphoneEnabled: audioActive,

    });

  }, [sendSignal]);

  // ================= INITIALIZE LOCAL MEDIA =================

  const initializeLocalMedia = useCallback(
    async (): Promise<MediaStream | null> => {

      if (!sessionId) {

        setError("Session unavailable.");

        return null;

      }

      if (localStreamRef.current) {

        return localStreamRef.current;

      }

      if (initializingRef.current) {

        return null;

      }

      if (!navigator.mediaDevices?.getUserMedia) {

        setError(
          "Camera and microphone require HTTPS or localhost."
        );

        setCallStatus("ERROR");

        return null;

      }

      initializingRef.current = true;

      const requestId = ++mediaRequestRef.current;

      setCallStatus("INITIALIZING");

      setError("");

      try {

        const stream =
          await navigator.mediaDevices.getUserMedia(
            MEDIA_CONSTRAINTS
          );

        if (requestId !== mediaRequestRef.current) {

          stream.getTracks().forEach(
            (track) => track.stop()
          );

          return null;

        }

        localStreamRef.current = stream;

        setLocalStream(stream);

        setCameraEnabled(
          stream.getVideoTracks().some(
            (track) => track.enabled
          )
        );

        setMicrophoneEnabled(
          stream.getAudioTracks().some(
            (track) => track.enabled
          )
        );

        setCallStatus("WAITING");

        return stream;

      } catch (err) {

        if (requestId !== mediaRequestRef.current) {

          return null;

        }

        if (err instanceof DOMException) {

          switch (err.name) {

            case "NotAllowedError":

              setError(
                "Camera or microphone permission denied."
              );

              break;

            case "NotFoundError":

              setError(
                "Camera or microphone not found."
              );

              break;

            case "NotReadableError":

              setError(
                "Camera or microphone is unavailable."
              );

              break;

            case "OverconstrainedError":

              setError(
                "Requested media settings are unsupported."
              );

              break;

            default:

              setError(
                "Unable to access camera and microphone."
              );

          }

        } else {

          setError("Unable to initialize media.");

        }

        setCallStatus("ERROR");

        return null;

      } finally {

        if (requestId === mediaRequestRef.current) {

          initializingRef.current = false;

        }

      }

    },
    [sessionId]
  );

  // ================= CLOSE PEER CONNECTION =================

  const closePeerConnection = useCallback(() => {

    const peer = peerConnectionRef.current;

    peerConnectionRef.current = null;

    makingOfferRef.current = false;

    pendingCandidatesRef.current = [];

    if (peer) {

      peer.onicecandidate = null;

      peer.ontrack = null;

      peer.onconnectionstatechange = null;

      peer.close();

    }

    remoteStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    remoteStreamRef.current = null;

  }, []);

  // ================= CREATE PEER CONNECTION =================

  const createPeerConnection = useCallback(
    (): RTCPeerConnection => {

      const existingPeer = peerConnectionRef.current;

      if (
        existingPeer &&
        existingPeer.signalingState !== "closed"
      ) {

        return existingPeer;

      }

      const stream = localStreamRef.current;

      if (!stream) {

        throw new Error("Local media unavailable.");

      }

      const peer =
        new RTCPeerConnection(WEBRTC_CONFIG);

      peerConnectionRef.current = peer;

      stream.getTracks().forEach((track) => {

        peer.addTrack(track, stream);

      });

      const incomingStream = new MediaStream();

      remoteStreamRef.current = incomingStream;

      setRemoteStream(incomingStream);

      // ================= REMOTE MEDIA =================

      peer.ontrack = (event) => {

        if (peerConnectionRef.current !== peer) {
          return;
        }

        const tracks = event.streams[0]
          ? event.streams[0].getTracks()
          : [event.track];

        tracks.forEach((track) => {

          const exists = incomingStream
            .getTracks()
            .some((item) => item.id === track.id);

          if (!exists) {
            incomingStream.addTrack(track);
          }

        });

        const updatedStream = new MediaStream(
          incomingStream.getTracks()
        );

        remoteStreamRef.current = updatedStream;

        setRemoteStream(updatedStream);

      };

// ================= OUTGOING ICE =================

      peer.onicecandidate = (event) => {

        if (
          peerConnectionRef.current !== peer ||
          !event.candidate ||
          !event.candidate.candidate
        ) return;

        sendSignal("ICE_CANDIDATE", {

          ...event.candidate.toJSON(),

        });

      };

      // ================= CONNECTION STATE =================

      peer.onconnectionstatechange = () => {

        if (peerConnectionRef.current !== peer) {

          return;

        }

        switch (peer.connectionState) {

          case "new":

            setCallStatus("WAITING");

            break;

          case "connecting":

            setCallStatus("CONNECTING");

            break;

          case "connected":

            setCallStatus("CONNECTED");

            setError("");

            broadcastMediaStatus();

            break;

          case "disconnected":

            setCallStatus("DISCONNECTED");

            setRemoteCameraEnabled(null);

            setRemoteMicrophoneEnabled(null);

            break;

          case "failed":

            setCallStatus("ERROR");

            setRemoteCameraEnabled(null);

            setRemoteMicrophoneEnabled(null);

            setError(
              "Connection failed. End the call and try again."
            );

            break;

          case "closed":

            setCallStatus("IDLE");

            break;

        }

      };

      return peer;

    },
    [sendSignal, broadcastMediaStatus]
  );

  // ================= PROCESS BUFFERED ICE =================

  const flushPendingCandidates = useCallback(
    async (peer: RTCPeerConnection) => {

      if (!peer.remoteDescription) return;

      const candidates = [
        ...pendingCandidatesRef.current,
      ];

      pendingCandidatesRef.current = [];

      for (const candidate of candidates) {

        if (peerConnectionRef.current !== peer) {

          return;

        }

        try {

          await peer.addIceCandidate(candidate);

        } catch {

          if (peerConnectionRef.current === peer) {

            setError(
              "Unable to process a network candidate."
            );

          }

        }

      }

    },
    []
  );

  // ================= CREATE OFFER =================

  const createOffer = useCallback(async () => {

    if (
      currentUserRole !== "MENTOR" ||
      !callActiveRef.current ||
      !connectedRef.current ||
      !localStreamRef.current ||
      makingOfferRef.current
    ) return;

    makingOfferRef.current = true;

    let peer: RTCPeerConnection | null = null;

    try {

      peer = createPeerConnection();

      if (
        peer.signalingState !== "stable" ||
        peer.localDescription
      ) return;

      setCallStatus("CONNECTING");

      const offer = await peer.createOffer();

      if (peerConnectionRef.current !== peer) return;

      await peer.setLocalDescription(offer);

      if (peerConnectionRef.current !== peer) return;

      const description = peer.localDescription as RTCSessionDescription | null;

      if (!description) {

        throw new Error("Missing local offer.");

      }

      const sent = sendSignal("OFFER", {

        type: description.type,

        sdp: description.sdp,

      });

      if (!sent) {

        throw new Error("Unable to send offer.");

      }

    } catch {

      if (peer && peerConnectionRef.current !== peer) {

        return;

      }

      setError("Unable to create call offer.");

      setCallStatus("ERROR");

    } finally {

      if (!peer || peerConnectionRef.current === peer) {

        makingOfferRef.current = false;

      }

    }

  }, [
    currentUserRole,
    createPeerConnection,
    sendSignal,
  ]);

  // ================= HANDLE OFFER =================

  const handleOffer = useCallback(
    async (payload: Record<string, unknown>) => {

      if (
        currentUserRole !== "STUDENT" ||
        !callActiveRef.current ||
        !localStreamRef.current ||
        payload.type !== "offer" ||
        typeof payload.sdp !== "string"
      ) return;

      let peer: RTCPeerConnection | null = null;

      try {

        peer = createPeerConnection();

        if (
          peer.signalingState !== "stable" ||
          peer.remoteDescription
        ) return;

        setCallStatus("CONNECTING");

        await peer.setRemoteDescription({

          type: "offer",

          sdp: payload.sdp,

        });

        if (peerConnectionRef.current !== peer) return;

        await flushPendingCandidates(peer);

        if (peerConnectionRef.current !== peer) return;

        const answer = await peer.createAnswer();

        if (peerConnectionRef.current !== peer) return;

        await peer.setLocalDescription(answer);

        if (peerConnectionRef.current !== peer) return;

        const description = peer.localDescription as RTCSessionDescription | null;

        if (!description) {

          throw new Error("Missing local answer.");

        }

        const sent = sendSignal("ANSWER", {

          type: description.type,

          sdp: description.sdp,

        });

        if (!sent) {

          throw new Error("Unable to send answer.");

        }

      } catch {

        if (peer && peerConnectionRef.current !== peer) {

          return;

        }

        setError("Unable to process call offer.");

        setCallStatus("ERROR");

      }

    },
    [
      currentUserRole,
      createPeerConnection,
      flushPendingCandidates,
      sendSignal,
    ]
  );

  // ================= HANDLE ANSWER =================

  const handleAnswer = useCallback(
    async (payload: Record<string, unknown>) => {

      const peer = peerConnectionRef.current;

      if (
        currentUserRole !== "MENTOR" ||
        !peer ||
        peer.signalingState !== "have-local-offer" ||
        payload.type !== "answer" ||
        typeof payload.sdp !== "string"
      ) return;

      try {

        await peer.setRemoteDescription({

          type: "answer",

          sdp: payload.sdp,

        });

        if (peerConnectionRef.current !== peer) return;

        await flushPendingCandidates(peer);

      } catch {

        if (peerConnectionRef.current !== peer) return;

        setError("Unable to process call answer.");

        setCallStatus("ERROR");

      }

    },
    [
      currentUserRole,
      flushPendingCandidates,
    ]
  );

  // ================= HANDLE INCOMING ICE =================

  const handleIceCandidate = useCallback(
    async (payload: Record<string, unknown>) => {

      if (
        !callActiveRef.current ||
        typeof payload.candidate !== "string" ||
        !payload.candidate
      ) return;

      const candidate: RTCIceCandidateInit = {

        candidate: payload.candidate,

        sdpMid:
          typeof payload.sdpMid === "string"
            ? payload.sdpMid
            : null,

        sdpMLineIndex:
          typeof payload.sdpMLineIndex === "number"
            ? payload.sdpMLineIndex
            : null,

        usernameFragment:
          typeof payload.usernameFragment === "string"
            ? payload.usernameFragment
            : null,

      };

      if (
        candidate.sdpMid === null &&
        candidate.sdpMLineIndex === null
      ) return;

      const peer = peerConnectionRef.current;

      if (!peer || !peer.remoteDescription) {

        if (pendingCandidatesRef.current.length < 256) {

          pendingCandidatesRef.current.push(candidate);

        }

        return;

      }

      try {

        await peer.addIceCandidate(candidate);

      } catch {

        if (peerConnectionRef.current === peer) {

          setError("Unable to add ICE candidate.");

        }

      }

    },
    []
  );

  // ================= SWITCH MEDIA DEVICE =================

  const switchMediaDevice = useCallback(
    async (
      kind: "video" | "audio",
      deviceId: string
    ): Promise<boolean> => {

      const stream = localStreamRef.current;

      if (!stream || switchingDeviceRef.current) {

        return false;

      }

      if (!navigator.mediaDevices?.getUserMedia) {

        setError("Media devices are unavailable.");

        return false;

      }

      switchingDeviceRef.current = true;

      setSwitchingDevice(true);

      setError("");

      const requestId = mediaRequestRef.current;

      let replacementStream: MediaStream | null = null;

      let replacementTrack: MediaStreamTrack | undefined;

      let committed = false;

      try {

        const oldTrack = stream
          .getTracks()
          .find((track) => track.kind === kind);

        if (!oldTrack) {

          throw new Error(
            "No existing media track found."
          );

        }

        const device = deviceId
          ? { deviceId: { exact: deviceId } }
          : {};

        const constraints: MediaStreamConstraints =
          kind === "video"
            ? {
                video: {
                  width: { ideal: 640 },
                  height: { ideal: 480 },
                  frameRate: { ideal: 24, max: 30 },
                  ...device,
                },
                audio: false,
              }
            : {
                video: false,
                audio: {
                  echoCancellation: true,
                  noiseSuppression: true,
                  autoGainControl: true,
                  ...device,
                },
              };

        replacementStream =
          await navigator.mediaDevices.getUserMedia(
            constraints
          );

        replacementTrack = replacementStream
          .getTracks()
          .find((track) => track.kind === kind);

        if (
          !replacementTrack ||
          replacementTrack.readyState !== "live"
        ) {

          throw new Error(
            "Unable to access selected device."
          );

        }

        if (
          requestId !== mediaRequestRef.current ||
          localStreamRef.current !== stream
        ) {

          return false;

        }

        replacementTrack.enabled = oldTrack.enabled;

        const peer = peerConnectionRef.current;

        if (peer) {

          const sender = peer
            .getSenders()
            .find((item) => item.track === oldTrack);

          if (!sender) {

            throw new Error(
              "Unable to find outgoing media sender."
            );

          }

          await sender.replaceTrack(replacementTrack);

        }

        if (
          requestId !== mediaRequestRef.current ||
          localStreamRef.current !== stream ||
          peerConnectionRef.current !== peer
        ) {

          return false;

        }

        replacementTrack.enabled = oldTrack.enabled;

        stream.removeTrack(oldTrack);

        stream.addTrack(replacementTrack);

        oldTrack.stop();

        committed = true;

        const updatedStream =
          new MediaStream(stream.getTracks());

        localStreamRef.current = updatedStream;

        setLocalStream(updatedStream);

        if (kind === "video") {

          setCameraEnabled(replacementTrack.enabled);

        } else {

          setMicrophoneEnabled(replacementTrack.enabled);

        }

        broadcastMediaStatus();

        setError("");

        return true;

      } catch (err) {

        if (requestId !== mediaRequestRef.current) {

          return false;

        }

        if (err instanceof DOMException) {

          switch (err.name) {

            case "NotAllowedError":

              setError("Device permission denied.");

              break;

            case "NotFoundError":

              setError(
                "Selected device was not found."
              );

              break;

            case "NotReadableError":

              setError(
                "Selected device is busy or unavailable."
              );

              break;

            case "OverconstrainedError":

              setError(
                "Selected device does not support the requested settings."
              );

              break;

            default:

              setError("Unable to switch media device.");

          }

        } else {

          setError(
            err instanceof Error
              ? err.message
              : "Unable to switch media device."
          );

        }

        return false;

      } finally {

        replacementStream?.getTracks().forEach((track) => {

          if (!committed || track !== replacementTrack) {

            track.stop();

          }

        });

        if (requestId === mediaRequestRef.current) {

          switchingDeviceRef.current = false;

          setSwitchingDevice(false);

        }

      }

    },
    [broadcastMediaStatus]
  );

  // ================= SWITCH CAMERA =================

  const switchCamera = useCallback(
    (deviceId: string): Promise<boolean> => {

      return switchMediaDevice("video", deviceId);

    },
    [switchMediaDevice]
  );

  // ================= SWITCH MICROPHONE =================

  const switchMicrophone = useCallback(
    (deviceId: string): Promise<boolean> => {

      return switchMediaDevice("audio", deviceId);

    },
    [switchMediaDevice]
  );

  // ================= TOGGLE CAMERA =================

  const toggleCamera = useCallback(() => {

    const tracks = localStreamRef.current
      ?.getVideoTracks()
      .filter((track) => track.readyState === "live");

    if (!tracks?.length) {

      setError(
        "Camera unavailable. Select another camera."
      );

      return;

    }

    const enabled = !tracks.some(
      (track) => track.enabled
    );

    tracks.forEach((track) => {

      track.enabled = enabled;

    });

    setCameraEnabled(enabled);

    broadcastMediaStatus();

  }, [broadcastMediaStatus]);

  // ================= TOGGLE MICROPHONE =================

  const toggleMicrophone = useCallback(() => {

    const tracks = localStreamRef.current
      ?.getAudioTracks()
      .filter((track) => track.readyState === "live");

    if (!tracks?.length) {

      setError(
        "Microphone unavailable. Select another microphone."
      );

      return;

    }

    const enabled = !tracks.some(
      (track) => track.enabled
    );

    tracks.forEach((track) => {

      track.enabled = enabled;

    });

    setMicrophoneEnabled(enabled);

    broadcastMediaStatus();

  }, [broadcastMediaStatus]);

  // ================= RELEASE RESOURCES =================

  const releaseResources = useCallback(() => {

    mediaRequestRef.current++;

    switchingDeviceRef.current = false;

    initializingRef.current = false;

    callActiveRef.current = false;

    closePeerConnection();

    localStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    localStreamRef.current = null;

    signalQueueRef.current = Promise.resolve();

  }, [closePeerConnection]);

  // ================= CLEANUP CALL =================

  const cleanupCall = useCallback(() => {

    releaseResources();

    setSwitchingDevice(false);

    setLocalStream(null);

    setRemoteStream(null);

    setCameraEnabled(false);

    setMicrophoneEnabled(false);

    setRemoteCameraEnabled(null);

    setRemoteMicrophoneEnabled(null);

    setCallStatus("IDLE");

    setError("");

  }, [releaseResources]);

  // ================= START CALL =================

  const startCall = useCallback(async () => {

    if (
      !sessionId ||
      currentUserId === null ||
      !currentUserRole ||
      !connectedRef.current
    ) {

      setError(
        "Please wait for the signaling connection."
      );

      return false;

    }

    if (callActiveRef.current) {

      return false;

    }

    const stream = await initializeLocalMedia();

    if (!stream || localStreamRef.current !== stream) {

      return false;

    }

    if (!connectedRef.current) {

      cleanupCall();

      setError("Signaling connection interrupted.");

      return false;

    }

    callActiveRef.current = true;

    setCallStatus("WAITING");

    setError("");

    sendSignal("READY");

    broadcastMediaStatus();

    return true;

  }, [
    sessionId,
    currentUserId,
    currentUserRole,
    initializeLocalMedia,
    cleanupCall,
    sendSignal,
    broadcastMediaStatus,
  ]);

  // ================= END CALL =================

  const endCall = useCallback(() => {

    if (callActiveRef.current) {

      sendSignal("HANGUP");

    }

    cleanupCall();

  }, [
    sendSignal,
    cleanupCall,
  ]);

  // ================= HANDLE INCOMING SIGNAL =================

  const handleIncomingSignal = useCallback(
    (payload: unknown) => {

      if (
        !sessionId ||
        currentUserId === null ||
        !payload ||
        typeof payload !== "object"
      ) return;

      const signal =
        payload as Partial<WebRTCSignal>;

      if (
        typeof signal.senderId !== "number" ||
        signal.senderId === currentUserId
      ) return;

      if (
        !signal.payload ||
        typeof signal.payload !== "object" ||
        Array.isArray(signal.payload)
      ) return;

      const signalPayload = signal.payload;

      const requestId = mediaRequestRef.current;

      signalQueueRef.current =
        signalQueueRef.current

          .then(async () => {

            if (
              requestId !== mediaRequestRef.current ||
              !callActiveRef.current
            ) return;

            switch (signal.type) {

              case "READY":

                if (currentUserRole === "MENTOR") {

                  await createOffer();

                }

                broadcastMediaStatus();

                break;

              case "OFFER":

                await handleOffer(signalPayload);

                break;

              case "ANSWER":

                await handleAnswer(signalPayload);

                break;

              case "ICE_CANDIDATE":

                await handleIceCandidate(signalPayload);

                break;

              // ================= REMOTE MEDIA STATUS =================

              case "MEDIA_STATUS":

                if (
                  typeof signalPayload.cameraEnabled ===
                    "boolean" &&
                  typeof signalPayload.microphoneEnabled ===
                    "boolean"
                ) {

                  setRemoteCameraEnabled(
                    signalPayload.cameraEnabled
                  );

                  setRemoteMicrophoneEnabled(
                    signalPayload.microphoneEnabled
                  );

                }

                break;

              case "HANGUP":

                cleanupCall();

                setError(
                  "The other participant ended the call."
                );

                break;

            }

          })

          .catch(() => {

            if (
              requestId === mediaRequestRef.current
            ) {

              setError(
                "Unable to process WebRTC signal."
              );

            }

          });

    },
    [
      sessionId,
      currentUserId,
      currentUserRole,
      createOffer,
      handleOffer,
      handleAnswer,
      handleIceCandidate,
      broadcastMediaStatus,
      cleanupCall,
    ]
  );

  // ================= READINESS AND RECONNECTION =================

  useEffect(() => {

    if (
      !sessionId ||
      !connected ||
      !localStream
    ) return;

    function announceReady() {

      if (!callActiveRef.current) return;

      const peer = peerConnectionRef.current;

      if (
        peer?.connectionState === "connected" ||
        peer?.connectionState === "failed"
      ) return;

      if (!peer?.localDescription) {

        sendSignal("READY");

      }

    }

    const readinessTimer = window.setTimeout(
      announceReady,
      0
    );

    const timer = window.setInterval(
      announceReady,
      3000
    );

    return () => {

      window.clearTimeout(readinessTimer);

      window.clearInterval(timer);

    };

  }, [
    sessionId,
    connected,
    localStream,
    sendSignal,
  ]);

  // ================= MEDIA STATUS SYNCHRONIZATION =================

  useEffect(() => {

    if (
      !sessionId ||
      !connected ||
      !localStream
    ) return;

    const mediaStatusTimer = window.setTimeout(
      broadcastMediaStatus,
      0
    );

    const tracks = localStream.getTracks();

    tracks.forEach((track) => {

      track.addEventListener(
        "ended",
        broadcastMediaStatus
      );

      track.addEventListener(
        "mute",
        broadcastMediaStatus
      );

      track.addEventListener(
        "unmute",
        broadcastMediaStatus
      );

    });

    // Recover missed media status updates.

    const timer = window.setInterval(
      broadcastMediaStatus,
      5000
    );

    return () => {

      window.clearTimeout(mediaStatusTimer);

      window.clearInterval(timer);

      tracks.forEach((track) => {

        track.removeEventListener(
          "ended",
          broadcastMediaStatus
        );

        track.removeEventListener(
          "mute",
          broadcastMediaStatus
        );

        track.removeEventListener(
          "unmute",
          broadcastMediaStatus
        );

      });

    };

  }, [
    sessionId,
    connected,
    localStream,
    broadcastMediaStatus,
  ]);

  // ================= SIGNALING STATUS =================

  useEffect(() => {

    const signalingTimer = window.setTimeout(() => {

      if (!callActiveRef.current) return;

      if (!connected) {

        setRemoteCameraEnabled(null);

        setRemoteMicrophoneEnabled(null);

        setError(
          "Signaling disconnected. Waiting for reconnection."
        );

        if (
          peerConnectionRef.current?.connectionState
            !== "connected"
        ) {

          setCallStatus("DISCONNECTED");

        }

      } else {

        const peer = peerConnectionRef.current;

        if (peer?.connectionState === "connected") {

          setCallStatus("CONNECTED");

          setError("");

          broadcastMediaStatus();

        } else if (!peer?.localDescription) {

          setCallStatus("WAITING");

          setError("");

        } else {

          setError(
            "If the call does not connect, end it and try again."
          );

        }

      }

    }, 0);

    return () => {

      window.clearTimeout(signalingTimer);

    };

  }, [

    connected,

    broadcastMediaStatus,

  ]);

  // ================= SESSION LIFECYCLE =================

  useEffect(() => {

    const initializationTimer = window.setTimeout(() => {

      cleanupCall();

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      releaseResources();

    };

  }, [

    sessionId,

    cleanupCall,

    releaseResources,

  ]);

// ================= RETURN HOOK DATA =================

  return {

    sessionId,

    currentUserId,

    currentUserRole,

    connected,

    localStream,

    remoteStream,

    callStatus,

    error,

    cameraEnabled,

    microphoneEnabled,

    remoteCameraEnabled,

    remoteMicrophoneEnabled,

    switchingDevice,

    startCall,

    endCall,

    toggleCamera,

    toggleMicrophone,

    switchCamera,

    switchMicrophone,

    handleIncomingSignal,

    cleanupCall,

  };

}