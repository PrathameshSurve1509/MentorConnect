"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";

import { useAuth } from "../../../hooks/useAuth";
import { apiPost, ApiError } from "../../../lib/api";

import { useSessionWebSocket } from "../../../hooks/useSessionWebSocket";
import { useCollaborativeEditor } from "../../../hooks/useCollaborativeEditor";
import { useCollaborationAwareness } from "../../../hooks/useCollaborationAwareness";
import { useSessionChat } from "../../../hooks/useSessionChat";
import { useWebRTC } from "../../../hooks/useWebRTC";

import SessionChat from "../../../components/SessionChat";
import VideoCall from "../../../components/VideoCall";
import MediaSettings from "../../../components/MediaSettings";

// ================= DYNAMIC EDITOR =================

const CodeEditor = dynamic(
  () => import("../../../components/CodeEditor"),
  { ssr: false }
);

// ================= SESSION ROOM TYPE =================

interface SessionRoom {
  sessionId: number;
  roomId: string;
  topic: string;
  mentorId: number;
  mentorName: string;
  studentId: number;
  studentName: string;
  startTime: string;
  endTime: string;
  status: string;
  currentUserRole: "MENTOR" | "STUDENT";
  roomUrl: string;
}

// ================= FORMAT SESSION TIME =================

function formatTime(seconds: number) {

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const secs = seconds % 60;

  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

}

// ================= SESSION ROOM PAGE =================

export default function SessionRoomPage() {

  const params = useParams();

  const router = useRouter();

  // ================= CENTRALIZED AUTHENTICATION =================

  const {
    user,
    loading: authLoading,
    authenticated,
    logout,
  } = useAuth({
    required: true,
  });

  const userId = user?.id ?? null;

  const userRole = user?.role ?? null;

  const userName = user?.name ?? "";

  // ================= VALIDATE SESSION ID =================

  const rawSessionId = params.id;

  const sessionId =
    typeof rawSessionId === "string" &&
    /^[1-9][0-9]*$/.test(rawSessionId) &&
    Number.isSafeInteger(Number(rawSessionId))
      ? Number(rawSessionId)
      : null;

  // ================= STATE =================

  const [room, setRoom] =
    useState<SessionRoom | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [remainingTime, setRemainingTime] =
    useState(0);

  const [leaving, setLeaving] =
    useState(false);

  // ================= MESSAGE HANDLER REFERENCES =================

  const codeHandlerRef =
    useRef<((payload: unknown) => void) | null>(null);

  const signalHandlerRef =
    useRef<((payload: unknown) => void) | null>(null);

  const chatHandlerRef =
    useRef<((payload: unknown) => void) | null>(null);

  const awarenessHandlerRef =
    useRef<((data: Uint8Array) => void) | null>(null);

  // ================= ROOM OWNERSHIP =================

  const roomMatchesUser =
    room !== null &&
    userId !== null &&
    room.currentUserRole === userRole &&
    (
      room.currentUserRole === "MENTOR"
        ? room.mentorId === userId
        : room.studentId === userId
    );

  // ================= ACTIVE SESSION =================

  const activeSessionId =
    authenticated &&
    !authLoading &&
    !loading &&
    !leaving &&
    !error &&
    room &&
    roomMatchesUser &&
    room.sessionId === sessionId &&
    room.status === "APPROVED" &&
    remainingTime > 0
      ? room.sessionId
      : null;

  // ================= WEBSOCKET =================

  const {
    status: socketStatus,
    error: socketError,
    connected,
    sendMessage,
  } = useSessionWebSocket(

    activeSessionId,

    activeSessionId !== null,

    (channel, payload) => {

      if (channel === "code") {

        codeHandlerRef.current?.(payload);

      }

      if (channel === "chat") {

        chatHandlerRef.current?.(payload);

      }

      if (channel === "signal") {

        signalHandlerRef.current?.(payload);

      }

    }

  );

  // ================= COLLABORATIVE EDITOR =================

  const {
    document: sharedDocument,
    error: collaborationError,
    handleRemoteMessage,
    sendCollaborationMessage,
  } = useCollaborativeEditor({

    sessionId: activeSessionId,

    connected,

    sendMessage,

    onAwarenessMessage: (data) =>
      awarenessHandlerRef.current?.(data),

  });

  // ================= CURRENT PARTICIPANT =================

  const participant = useMemo(() => {

    if (
      activeSessionId === null ||
      userId === null ||
      userRole === null
    ) {

      return null;

    }

    return {
      id: userId,
      name: userName,
      role: userRole,
    };

  }, [
    activeSessionId,
    userId,
    userName,
    userRole,
  ]);

  // ================= COLLABORATION AWARENESS =================

  const {
    awareness,
    participantCount,
    error: awarenessError,
    handleRemoteAwareness,
  } = useCollaborationAwareness({

    document: sharedDocument,

    participant,

    connected,

    sendCollaborationMessage,

  });

  // ================= REAL-TIME CHAT =================

  const {
    messages: chatMessages,
    loading: chatLoading,
    error: chatError,
    sendChatMessage,
    handleIncomingMessage,
  } = useSessionChat({

    sessionId: activeSessionId,

    connected,

    sendMessage,

  });

  // ================= WEBRTC VIDEO CALL =================

  const {
    localStream,
    remoteStream,
    callStatus,
    error: videoError,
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
  } = useWebRTC({

    sessionId: activeSessionId,

    currentUserId: participant?.id ?? null,

    currentUserRole: participant?.role ?? null,

    connected,

    sendMessage,

  });

  // ================= REGISTER MESSAGE HANDLERS =================

  useEffect(() => {

    signalHandlerRef.current =
      handleIncomingSignal;

    codeHandlerRef.current =
      handleRemoteMessage;

    chatHandlerRef.current =
      handleIncomingMessage;

    awarenessHandlerRef.current =
      handleRemoteAwareness;

    return () => {

      signalHandlerRef.current = null;

      codeHandlerRef.current = null;

      chatHandlerRef.current = null;

      awarenessHandlerRef.current = null;

    };

  }, [
    handleRemoteMessage,
    handleIncomingMessage,
    handleRemoteAwareness,
    handleIncomingSignal,
  ]);

  // ================= JOIN SESSION =================

  useEffect(() => {

    if (authLoading) return;

    const controller = new AbortController();

    const initializationTimer = window.setTimeout(() => {

    if (
      !authenticated ||
      userId === null ||
      userRole === null
    ) {

      setRoom(null);

      setRemainingTime(0);

      setLoading(false);

      return;

    }

    if (sessionId === null) {

      setRoom(null);

      setRemainingTime(0);

      setError("Invalid session ID.");

      setLoading(false);

      return;

    }

    

    async function joinSession() {

      setLoading(true);

      setError("");

      setRoom(null);

      setRemainingTime(0);

      setLeaving(false);

      try {

        // ================= CENTRALIZED API REQUEST =================

        const data = await apiPost<SessionRoom>(

          `/api/sessions/${sessionId}/join`,

          undefined,

          {
            signal: controller.signal,
          }

        );

        if (controller.signal.aborted) return;

        // ================= VALIDATE SESSION RESPONSE =================

        if (
          !data ||
          typeof data !== "object" ||
          data.sessionId !== sessionId ||
          data.status !== "APPROVED"
        ) {

          throw new Error(
            "Invalid session room response."
          );

        }

        // ================= VERIFY PARTICIPANT =================

        const participantId =
          data.currentUserRole === "MENTOR"
            ? data.mentorId
            : data.studentId;

        if (
          data.currentUserRole !== userRole ||
          participantId !== userId
        ) {

          throw new Error(
            "Session participant verification failed."
          );

        }

        // ================= VALIDATE SESSION TIMING =================

        const startTime =
          new Date(data.startTime).getTime();

        const endTime =
          new Date(data.endTime).getTime();

        if (
          !Number.isFinite(startTime) ||
          !Number.isFinite(endTime) ||
          endTime <= startTime
        ) {

          throw new Error(
            "Invalid session timing."
          );

        }

        const now = Date.now();

        if (now < startTime) {

          throw new Error(
            "Your session has not started yet."
          );

        }

        const seconds = Math.max(

          0,

          Math.ceil(
            (endTime - now) / 1000
          )

        );

        setRemainingTime(seconds);

        setRoom(data);

      } catch (err) {

        if (controller.signal.aborted) return;

        if (err instanceof ApiError) {

          if (err.status === 401) {

            logout();

            return;

          }

          if (err.status === 403) {

            setError(
              "You cannot join this session. Check your session approval and scheduled time."
            );

            return;

          }

          if (err.status === 404) {

            setError("Session not found.");

            return;

          }

          if (err.status === 0) {

            setError(
              "Unable to connect to the backend server."
            );

            return;

          }

        }

        setError(

          err instanceof Error

            ? err.message

            : "Unable to join session."

        );

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false);

        }

      }

    }

    void joinSession();

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      controller.abort();

    };

  }, [
    sessionId,
    authLoading,
    authenticated,
    userId,
    userRole,
    logout,
  ]);

  // ================= SESSION TIMER =================

  useEffect(() => {

    if (
      !room ||
      !authenticated ||
      !roomMatchesUser ||
      room.sessionId !== sessionId ||
      leaving
    ) {

      return;

    }

    const endTime =
      new Date(room.endTime).getTime();

    let timer: number | undefined;

    let expiryTimer: number | undefined;

    function updateTimer() {

      const seconds = Math.max(

        0,

        Math.ceil(
          (endTime - Date.now()) / 1000
        )

      );

      setRemainingTime(seconds);

      if (seconds === 0) {

        window.clearInterval(timer);

        window.clearTimeout(expiryTimer);

      }

    }

    function scheduleExpiry() {

      window.clearTimeout(expiryTimer);

      const remaining =
        endTime - Date.now();

      if (remaining <= 0) {

        updateTimer();

        return;

      }

      expiryTimer = window.setTimeout(

        scheduleExpiry,

        Math.min(
          remaining,
          2147483647
        )

      );

    }

    const initialTimer = window.setTimeout(updateTimer, 0);

    if (endTime > Date.now()) {

      timer = window.setInterval(
        updateTimer,
        1000
      );

      scheduleExpiry();

    }

    // Refresh when returning to the browser tab.

    document.addEventListener(
      "visibilitychange",
      updateTimer
    );

    window.addEventListener(
      "focus",
      updateTimer
    );

    return () => {

      window.clearTimeout(initialTimer);

      window.clearInterval(timer);

      window.clearTimeout(expiryTimer);

      document.removeEventListener(
        "visibilitychange",
        updateTimer
      );

      window.removeEventListener(
        "focus",
        updateTimer
      );

    };

  }, [
    room,
    authenticated,
    roomMatchesUser,
    sessionId,
    leaving,
  ]);

  // ================= NAVIGATION =================

  function goToSessions() {

    router.replace(

      userRole === "MENTOR"

        ? "/mentor/sessions"

        : userRole === "STUDENT"

          ? "/student/sessions"

          : "/login"

    );

  }

  // ================= LEAVE SESSION =================

  function leaveSession() {

    if (leaving) return;

    const confirmed = window.confirm(

      "Are you sure you want to leave this session?"

    );

    if (!confirmed) return;

    // Stop video, audio and peer connection.

    endCall();

    // Disable all session integrations.

    setLeaving(true);

    goToSessions();

  }

  // ================= LOADING =================

  if (
    authLoading ||
    loading ||
    leaving ||
    !authenticated ||
    (
      room &&
      (
        room.sessionId !== sessionId ||
        !roomMatchesUser
      )
    )
  ) {

    return (

      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

        <div className="text-center">

          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />

          <h2 className="text-xl font-semibold">

            {leaving
              ? "Leaving Session..."
              : !authenticated && !authLoading
                ? "Redirecting to Login..."
                : "Joining Session..."}

          </h2>

          <p className="text-slate-400 mt-2">

            {leaving
              ? "Closing your session connections"
              : "Verifying your session access"}

          </p>

        </div>

      </div>

    );

  }

  // ================= ERROR =================

  if (error || !room) {

    return (

      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md text-center">

          <div className="text-5xl mb-4">

            🔒

          </div>

          <h1 className="text-2xl font-bold mb-3">

            Session Unavailable

          </h1>

          <p
            role="alert"
            className="text-slate-400 mb-6"
          >

            {error || "Session unavailable."}

          </p>

          <button
            type="button"
            onClick={goToSessions}
            className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl"
          >

            Back to Sessions

          </button>

        </div>

      </div>

    );

  }

  // ================= SESSION ENDED =================

  if (
    remainingTime === 0
  ) {

    return (

      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">

          <div className="text-5xl mb-4">

            ⏱️

          </div>

          <h1 className="text-2xl font-bold mb-4">

            Session Time Ended

          </h1>

          <p className="text-slate-400 mb-6">

            Your scheduled mentoring session has ended.

          </p>

          <button
            type="button"
            onClick={goToSessions}
            className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl"
          >

            Back to Sessions

          </button>

        </div>

      </div>

    );

  }

  // ================= MAIN SESSION ROOM =================

  return (

    <div className="min-h-screen bg-slate-950 text-white">

      {/* ================= HEADER ================= */}

      <header className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold text-indigo-400">

            MentorConnect

          </h1>

          <p className="text-slate-400 text-sm mt-1">

            {room.topic}

          </p>

        </div>

        <div className="flex flex-wrap items-center gap-4">

          {/* CURRENT USER ROLE */}

          <span className="bg-indigo-500/10 text-indigo-400 px-3 py-2 rounded-lg text-sm">

            {room.currentUserRole}

          </span>

          {/* WEBSOCKET CONNECTION STATUS */}

          <span

            className={`px-3 py-2 rounded-lg text-sm ${

              connected

                ? "bg-green-500/10 text-green-400"

                : socketStatus === "CONNECTING"

                  ? "bg-yellow-500/10 text-yellow-400"

                  : "bg-red-500/10 text-red-400"

            }`}

          >

            {connected

              ? "● Connected"

              : socketStatus === "CONNECTING"

                ? "● Connecting..."

                : socketStatus === "ERROR"

                  ? "● Connection Error"

                  : "● Disconnected"}

          </span>

          {/* SESSION COUNTDOWN */}

          <div

            className={`px-4 py-2 rounded-lg font-mono ${

              remainingTime <= 300

                ? "bg-red-500/10 text-red-400"

                : "bg-slate-800"

            }`}

          >

            ⏱ {formatTime(remainingTime)}

          </div>

        </div>

      </header>

      {/* ================= MAIN CONTENT ================= */}

      <main className="p-5 space-y-5">

        {/* WEBSOCKET ERROR */}

        {socketError && (

          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4"
          >

            {socketError}

          </div>

        )}

        {/* SESSION EXPIRY WARNING */}

        {remainingTime <= 300 && (

          <div
            role="status"
            className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-xl p-4 text-sm"
          >

            Your session will end in{" "}

            {formatTime(remainingTime)}.

            Please complete your discussion.

          </div>

        )}

        {/* ================= WEBRTC VIDEO CALL ================= */}

        <VideoCall

          localStream={localStream}

          remoteStream={remoteStream}

          callStatus={callStatus}

          cameraEnabled={cameraEnabled}

          microphoneEnabled={microphoneEnabled}

          remoteCameraEnabled={remoteCameraEnabled}

          remoteMicrophoneEnabled={remoteMicrophoneEnabled}

          switchingDevice={switchingDevice}

          connected={connected}

          error={videoError}

          localUserName={

            room.currentUserRole === "MENTOR"

              ? room.mentorName

              : room.studentName

          }

          remoteUserName={

            room.currentUserRole === "MENTOR"

              ? room.studentName

              : room.mentorName

          }

          disabled={activeSessionId === null}

          onStartCall={startCall}

          onEndCall={endCall}

          onToggleCamera={toggleCamera}

          onToggleMicrophone={toggleMicrophone}

        />

        {/* ================= AUDIO AND VIDEO SETTINGS ================= */}

        {activeSessionId !== null && (

          <MediaSettings

            key={activeSessionId}

            localStream={localStream}

            cameraEnabled={cameraEnabled}

            microphoneEnabled={microphoneEnabled}

            switchingDevice={switchingDevice}

            onSwitchCamera={switchCamera}

            onSwitchMicrophone={switchMicrophone}

          />

        )}

        {/* ================= LEAVE SESSION ================= */}

        <div className="flex justify-center">

          <button

            type="button"

            onClick={leaveSession}

            disabled={leaving}

            className="bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-semibold transition"

          >

            {leaving
              ? "Leaving Session..."
              : "Leave Session"}

          </button>

        </div>

        {/* ================= EDITOR AND CHAT ================= */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* COLLABORATIVE CODE EDITOR */}

          <section className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

            <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">

              <span className="text-sm text-slate-300">

                {connected

                  ? "Collaboration Connected"

                  : "Waiting for Connection..."}

              </span>

              <span className="text-sm text-indigo-400">

                {participantCount} active editor clients

              </span>

            </div>

            {/* COLLABORATION ERRORS */}

            {(collaborationError || awarenessError) && (

              <div
                role="alert"
                className="bg-red-500/10 text-red-400 px-4 py-3 text-sm"
              >

                {collaborationError || awarenessError}

              </div>

            )}

            {/* MONACO COLLABORATIVE EDITOR */}

            <CodeEditor

              language="java"

              collaborative={true}

              document={sharedDocument}

              awareness={awareness}

              readOnly={

                activeSessionId === null ||

                !connected

              }

            />

          </section>

          {/* ================= REAL-TIME SESSION CHAT ================= */}

          <SessionChat

            messages={chatMessages}

            currentUserId={

              room.currentUserRole === "MENTOR"

                ? room.mentorId

                : room.studentId

            }

            connected={connected}

            loading={chatLoading}

            error={chatError}

            disabled={

              activeSessionId === null ||

              !connected

            }

            onSendMessage={sendChatMessage}

          />

        </div>

      </main>

    </div>

  );

}