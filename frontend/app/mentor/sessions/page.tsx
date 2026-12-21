"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type SessionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

interface Session {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  topic: string;
  description: string | null;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  meetingLink: string | null;
}

type Filter = "ALL" | SessionStatus;

const statusColors: Record<SessionStatus, string> = {
  PENDING: "bg-yellow-500/10 text-yellow-400",
  APPROVED: "bg-green-500/10 text-green-400",
  REJECTED: "bg-red-500/10 text-red-400",
  CANCELLED: "bg-slate-700 text-slate-300",
  COMPLETED: "bg-blue-500/10 text-blue-400",
};

export default function MentorSessionsPage() {

  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [sessions, setSessions] = useState<Session[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);

  // ================= SESSION CLOCK =================

  const [currentTime, setCurrentTime] =
    useState(() => Date.now());

  useEffect(() => {

    const updateTime = () => {

      setCurrentTime(Date.now());

    };

    const timer = window.setInterval(
      updateTime,
      1000
    );

    window.addEventListener("focus", updateTime);

    document.addEventListener(
      "visibilitychange",
      updateTime
    );

    return () => {

      window.clearInterval(timer);

      window.removeEventListener(
        "focus",
        updateTime
      );

      document.removeEventListener(
        "visibilitychange",
        updateTime
      );

    };

  }, []);

  // ================= LOAD SESSIONS =================

  useEffect(() => {

    const controller = new AbortController();

    const loadSessions = async () => {

      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {

        const response = await fetch(
          `${API_URL}/api/mentor/sessions`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 401) {

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");

          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load sessions.");
        }

        const data: Session[] = await response.json();

        if (!controller.signal.aborted) {
          setSessions(data);
        }

      } catch (err) {

        if (!controller.signal.aborted) {

          setError(
            err instanceof Error
              ? err.message
              : "Unable to connect to backend."
          );

        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    };

    loadSessions();

    return () => controller.abort();

  }, [API_URL, router, refresh]);

  // ================= UPDATE SESSION =================

  const updateSession = async (
    sessionId: number,
    status: Exclude<SessionStatus, "PENDING">
  ) => {

    if (processing !== null) return;

    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    if (
      status === "REJECTED" ||
      status === "CANCELLED"
    ) {

      const confirmed = window.confirm(
        `Are you sure you want to mark this session as ${status.toLowerCase()}?`
      );

      if (!confirmed) return;

    }

    setProcessing(sessionId);

    try {

      const response = await fetch(
        `${API_URL}/api/mentor/sessions/${sessionId}`,
        {
          method: "PUT",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            status,
          }),
        }
      );

      if (response.status === 401) {

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("You are not allowed to update this session.");
        return;
      }

      if (response.status === 409) {

        setError(
          "Session conflict detected. Please check the current session status and schedule."
        );

        setRefresh((previous) => previous + 1);
        return;
      }

      if (response.status === 400) {

        setError(
          "Invalid session status or session timing."
        );

        return;
      }

      if (response.status === 404) {

        setError("Session not found.");
        setRefresh((previous) => previous + 1);
        return;
      }

      if (!response.ok) {
        setError("Unable to update session.");
        return;
      }

      const updatedSession: Session =
        await response.json();

      setSessions((previous) =>
        previous.map((session) =>
          session.id === updatedSession.id
            ? updatedSession
            : session
        )
      );

      setSuccess(
        `Session ${status.toLowerCase()} successfully!`
      );

    } catch {

      setError("Unable to connect to backend.");

    } finally {

      setProcessing(null);

    }

  };

  // ================= SESSION STATISTICS =================

  const pendingCount = sessions.filter(
    (session) => session.status === "PENDING"
  ).length;

  const approvedCount = sessions.filter(
    (session) => session.status === "APPROVED"
  ).length;

  const completedCount = sessions.filter(
    (session) => session.status === "COMPLETED"
  ).length;

  const rejectedCount = sessions.filter(
    (session) => session.status === "REJECTED"
  ).length;

  const filteredSessions =
    filter === "ALL"
      ? sessions
      : sessions.filter(
          (session) => session.status === filter
        );

  const filters: Filter[] = [
    "ALL",
    "PENDING",
    "APPROVED",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
  ];

  // ================= DATE FORMAT =================

  const formatDate = (date: string) => {

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  };

  // ================= FRONTEND UI =================

  return (

    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navbar */}

      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <Link
          href="/mentor/dashboard"
          className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition"
        >
          Back to Dashboard
        </Link>

      </nav>

      <section className="max-w-6xl mx-auto px-6 py-10">

        {/* Page Heading */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-3xl font-bold">
              Manage Sessions
            </h2>

            <p className="text-slate-400 mt-2">
              Review and manage your mentoring sessions.
            </p>

          </div>

          <button
            onClick={() => setRefresh((previous) => previous + 1)}
            disabled={loading || processing !== null}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-5 py-3 rounded-xl transition"
          >
            Refresh
          </button>

        </div>

        {/* Error Message */}

        {error && (

          <div className="mt-6 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4">
            {error}
          </div>

        )}

        {/* Success Message */}

        {success && (

          <div className="mt-6 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4">
            {success}
          </div>

        )}

        {/* Loading */}

        {loading ? (

          <div className="text-center py-20 text-indigo-400">
            Loading sessions...
          </div>

        ) : (

          <>

            {/* Session Statistics */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

                <p className="text-slate-400">
                  Pending
                </p>

                <h3 className="text-3xl font-bold text-yellow-400 mt-3">
                  {pendingCount}
                </h3>

              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

                <p className="text-slate-400">
                  Approved
                </p>

                <h3 className="text-3xl font-bold text-green-400 mt-3">
                  {approvedCount}
                </h3>

              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

                <p className="text-slate-400">
                  Completed
                </p>

                <h3 className="text-3xl font-bold text-blue-400 mt-3">
                  {completedCount}
                </h3>

              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

                <p className="text-slate-400">
                  Rejected
                </p>

                <h3 className="text-3xl font-bold text-red-400 mt-3">
                  {rejectedCount}
                </h3>

              </div>

            </div>

            {/* Session Filters */}

            <div className="flex flex-wrap gap-3 mt-8">

              {filters.map((item) => (

                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    filter === item
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {item === "ALL" ? "All Sessions" : item}
                </button>

              ))}

            </div>

            {/* Empty Sessions */}

            {filteredSessions.length === 0 && !error && (

              <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">

                <h3 className="text-xl font-semibold">
                  No Sessions Found
                </h3>

                <p className="text-slate-400 mt-3">
                  Your matching session requests will appear here.
                </p>

              </div>

            )}

            {/* Session Cards */}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">

              {filteredSessions.map((session) => {

                const hasEnded =
                  new Date(session.endTime).getTime() <= currentTime;

                const hasStarted =
                  new Date(session.startTime).getTime() <= currentTime;

                return (

                  <div
                    key={session.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
                  >

                    {/* Session Topic */}

                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <h3 className="text-xl font-bold break-words">
                        {session.topic}
                      </h3>

                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[session.status]}`}
                      >
                        {session.status}
                      </span>

                    </div>

                    {/* Student Details */}

                    <div className="mt-5">

                      <p className="text-slate-400 text-sm">
                        Requested By
                      </p>

                      <p className="text-indigo-400 font-semibold mt-1">
                        {session.studentName}
                      </p>

                      <p className="text-slate-500 text-sm mt-1">
                        Student ID: {session.studentId}
                      </p>

                    </div>

                    {/* Description */}

                    <div className="mt-5">

                      <p className="text-slate-400 text-sm mb-2">
                        Description
                      </p>

                      <p className="text-slate-200 whitespace-pre-wrap break-words">
                        {session.description || "No description provided."}
                      </p>

                    </div>

                    {/* Session Date and Time */}

                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mt-5 space-y-3">

                      <div>

                        <p className="text-slate-400 text-sm">
                          Start Time
                        </p>

                        <p className="font-medium mt-1">
                          {formatDate(session.startTime)}
                        </p>

                      </div>

                      <div>

                        <p className="text-slate-400 text-sm">
                          End Time
                        </p>

                        <p className="font-medium mt-1">
                          {formatDate(session.endTime)}
                        </p>

                      </div>

                      <div>

                        <p className="text-slate-400 text-sm">
                          Duration
                        </p>

                        <p className="text-indigo-400 font-semibold mt-1">

                          {Math.round(
                            (
                              new Date(session.endTime).getTime() -
                              new Date(session.startTime).getTime()
                            ) / 60000
                          )} minutes

                        </p>

                      </div>

                    </div>

                    {/* Pending Session Actions */}

                    {session.status === "PENDING" && (

                      <div className="flex gap-3 mt-6">

                        <button
                          onClick={() =>
                            updateSession(session.id, "APPROVED")
                          }
                          disabled={processing !== null || hasStarted}
                          className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-3 rounded-xl font-semibold transition"
                        >
                          {processing === session.id
                            ? "Processing..."
                            : "Approve"}
                        </button>

                        <button
                          onClick={() =>
                            updateSession(session.id, "REJECTED")
                          }
                          disabled={processing !== null}
                          className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-3 rounded-xl font-semibold transition"
                        >
                          Reject
                        </button>

                      </div>

                    )}

                    {session.status === "PENDING" && hasStarted && (

                      <p className="text-yellow-400 text-sm mt-3">
                        The requested start time has already passed.
                      </p>

                    )}

                    {/* Approved Session Actions */}

                    {session.status === "APPROVED" && (

                      <div className="space-y-3 mt-6">

                        {/* Join Session */}

                        {hasStarted && !hasEnded && (

                          <Link
                            href={`/session/${session.id}`}
                            className="block w-full bg-green-600 hover:bg-green-700 px-4 py-3 rounded-xl font-semibold text-center transition"
                          >
                            Join Session
                          </Link>

                        )}

                        {!hasStarted && (

                          <div className="bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 rounded-xl p-3 text-center text-sm">
                            You can join when the scheduled session starts.
                          </div>

                        )}

                        {hasEnded && (

                          <div className="bg-slate-800 text-slate-400 rounded-xl p-3 text-center text-sm">
                            The scheduled session has ended.
                          </div>

                        )}


                        <button
                          onClick={() =>
                            updateSession(session.id, "COMPLETED")
                          }
                          disabled={processing !== null || !hasEnded}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-3 rounded-xl font-semibold transition"
                        >
                          Mark as Completed
                        </button>

                        {!hasEnded && (

                          <p className="text-slate-400 text-xs text-center">
                            Completion is available after the session ends.
                          </p>

                        )}

                        {!hasStarted && ( <button
                            onClick={() =>
                              updateSession(session.id, "CANCELLED")
                            }
                            disabled={processing !== null}
                            className="w-full bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 disabled:opacity-50 px-4 py-3 rounded-xl transition"
                          >
                            Cancel Session
                          </button>

                        )}

                      </div>

                    )}

                    {/* Completed Session */}

                    {session.status === "COMPLETED" && (

                      <div className="mt-6 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-center">
                        Session completed successfully
                      </div>

                    )}

                  </div>

                );

              })}

            </div>

          </>

        )}

      </section>

    </main>

  );

}