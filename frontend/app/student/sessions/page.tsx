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

type Filter =
  | "ALL"
  | "UPCOMING"
  | SessionStatus;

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

const statusColors: Record<SessionStatus, string> = {
  PENDING: "bg-yellow-500/10 text-yellow-400",
  APPROVED: "bg-green-500/10 text-green-400",
  REJECTED: "bg-red-500/10 text-red-400",
  CANCELLED: "bg-slate-700 text-slate-300",
  COMPLETED: "bg-blue-500/10 text-blue-400",
};

export default function StudentSessionsPage() {

  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [sessions, setSessions] = useState<Session[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] =
    useState<number | null>(null);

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

    const initialTimer = window.setTimeout(
      updateTime,
      0
    );

    const timer = window.setInterval(
      updateTime,
      1000
    );

    window.addEventListener(
      "focus",
      updateTime
    );

    document.addEventListener(
      "visibilitychange",
      updateTime
    );

    return () => {

      window.clearTimeout(initialTimer);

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
          `${API_URL}/api/student/sessions`,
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

  // ================= CANCEL SESSION =================

  const cancelSession = async (sessionId: number) => {

    if (processing !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this session?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setProcessing(sessionId);

    try {

      const response = await fetch(
        `${API_URL}/api/student/sessions/${sessionId}/cancel`,
        {
          method: "PUT",

          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("You cannot cancel this session.");
        return;
      }

      if (response.status === 400) {
        setError("This session can no longer be cancelled.");
        return;
      }

      if (response.status === 404) {
        setError("Session not found.");
        return;
      }

      if (response.status === 409) {
        setError("Session status has changed. Please refresh.");
        return;
      }

      if (!response.ok) {
        setError("Unable to cancel session.");
        return;
      }

      setSuccess("Session cancelled successfully!");

      setRefresh((previous) => previous + 1);

    } catch {

      setError("Unable to connect to backend.");

    } finally {

      setProcessing(null);

    }

  };

  // ================= SESSION STATISTICS =================

  const isUpcoming = (session: Session) => {

    return (
      session.status === "APPROVED" &&
      new Date(session.startTime).getTime() > currentTime
    );

  };

  const pendingCount = sessions.filter(
    (session) => session.status === "PENDING"
  ).length;

  const upcomingCount = sessions.filter(
    isUpcoming
  ).length;

  const completedCount = sessions.filter(
    (session) => session.status === "COMPLETED"
  ).length;

  const cancelledCount = sessions.filter(
    (session) => session.status === "CANCELLED"
  ).length;

  // ================= FILTER SESSIONS =================

  const filteredSessions = sessions.filter((session) => {

    if (filter === "ALL") {
      return true;
    }

    if (filter === "UPCOMING") {
      return isUpcoming(session);
    }

    return session.status === filter;

  });

  const filters: Filter[] = [
    "ALL",
    "UPCOMING",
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
          href="/student/dashboard"
          className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition"
        >
          Back to Dashboard
        </Link>

      </nav>

      <section className="max-w-6xl mx-auto px-6 py-10">

        {/* Heading */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-3xl font-bold">
              My Sessions
            </h2>

            <p className="text-slate-400 mt-2">
              View and manage your mentoring sessions.
            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <button
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              disabled={loading || processing !== null}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-5 py-3 rounded-xl transition"
            >
              Refresh
            </button>

            <Link
              href="/student/sessions/book"
              className="bg-indigo-600 hover:bg-indigo-700 px-5 py-3 rounded-xl font-semibold transition"
            >
              Book New Session
            </Link>

          </div>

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
            Loading your sessions...
          </div>

        ) : (

          <>

            {/* Statistics */}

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
                  Upcoming
                </p>

                <h3 className="text-3xl font-bold text-green-400 mt-3">
                  {upcomingCount}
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
                  Cancelled
                </p>

                <h3 className="text-3xl font-bold text-red-400 mt-3">
                  {cancelledCount}
                </h3>

              </div>

            </div>

            {/* Filters */}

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
                  {item === "ALL"
                    ? "All Sessions"
                    : item}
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
                  Your matching sessions will appear here.
                </p>

                <Link
                  href="/student/sessions/book"
                  className="inline-block bg-indigo-600 hover:bg-indigo-700 px-5 py-3 rounded-xl mt-5 transition"
                >
                  Book a Session
                </Link>

              </div>

            )}

            {/* Session Cards */}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">

              {filteredSessions.map((session) => {

                const hasStarted =
                  new Date(session.startTime).getTime() <= currentTime;

                const hasEnded =
                  new Date(session.endTime).getTime() <= currentTime;

                const canCancel =
                  session.status === "PENDING" ||
                  (
                    session.status === "APPROVED" &&
                    !hasStarted
                  );

                return (

                  <div
                    key={session.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
                  >

                    {/* Topic and Status */}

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

                    {/* Mentor Details */}

                    <div className="mt-5">

                      <p className="text-slate-400 text-sm">
                        Mentor
                      </p>

                      <p className="text-indigo-400 font-semibold mt-1">
                        {session.mentorName}
                      </p>

                      <p className="text-slate-500 text-sm mt-1">
                        Mentor ID: {session.mentorId}
                      </p>

                    </div>

                    {/* Description */}

                    <div className="mt-5">

                      <p className="text-slate-400 text-sm mb-2">
                        Description
                      </p>

                      <p className="text-slate-200 whitespace-pre-wrap break-words">
                        {session.description ||
                          "No description provided."}
                      </p>

                    </div>

                    {/* Date and Time */}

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

                    {/* Pending Status */}

                    {session.status === "PENDING" && (

                      <div className="mt-5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-xl p-3 text-sm">
                        Waiting for mentor approval.
                      </div>

                    )}

                    {/* Approved Status */}

                    {session.status === "APPROVED" && (

                      <div className="mt-5 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-sm">

                        {hasEnded
                          ? "Session has ended. Refresh to view the updated status."
                          : hasStarted
                            ? "Your scheduled session is in progress."
                            : "Your session has been approved."}

                      </div>

                    )}

                    {/* Rejected Status */}

                    {session.status === "REJECTED" && (

                      <div className="mt-5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
                        Your session request was rejected.
                      </div>

                    )}

                    {/* Cancelled Status */}

                    {session.status === "CANCELLED" && (

                      <div className="mt-5 bg-slate-800 text-slate-300 rounded-xl p-3 text-sm">
                        This session has been cancelled.
                      </div>

                    )}

                    {/* Completed Status */}

                    {session.status === "COMPLETED" && (

                      <div className="mt-5 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-xl p-3 text-center">
                        Session completed successfully!
                      </div>

                    )}
{/* Join Session */}

{session.status === "APPROVED" && !hasEnded && (

  <div className="mt-5">

    {hasStarted ? (

      <Link
        href={`/session/${session.id}`}
        className="block w-full text-center bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-semibold transition"
      >
        Join Session
      </Link>

    ) : (

      <button
        disabled
        className="w-full bg-slate-800 text-slate-400 px-4 py-3 rounded-xl cursor-not-allowed"
      >
        Join Session — Available at Start Time
      </button>

    )}

  </div>

)}
                    {/* Cancel Session */}

                    {canCancel && (

                      <button
                        onClick={() => cancelSession(session.id)}
                        disabled={processing !== null}
                        className="w-full mt-5 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 disabled:opacity-50 px-4 py-3 rounded-xl font-semibold transition"
                      >

                        {processing === session.id
                          ? "Cancelling..."
                          : "Cancel Session"}

                      </button>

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