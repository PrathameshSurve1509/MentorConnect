"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "../hooks/useAuth";
import { apiGet, ApiError } from "../lib/api";
import type { UserRole } from "../lib/auth";

// ================= TYPES =================

type Role = UserRole;

interface MentorProfile {
  id: number;
  userId: number;
  name: string;
  bio: string;
  skills: string;
  experience: number;
  designation: string;
  company: string;
  available: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StudentProfile {
  id: number;
  userId: number;
  name: string;
  bio: string;
  skills: string;
  education: string;
  learningGoals: string;
  experienceLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  createdAt: string;
  updatedAt: string;
}

interface ConnectionStats {
  connectedStudents?: number;
  connectedMentors?: number;
  pendingRequests?: number;
}

interface SessionStats {
  upcomingSessions: number;
  completedSessions: number;
  pendingSessions: number;
}

interface DashboardProps {
  requiredRole: Role;
}

// ================= DASHBOARD COMPONENT =================

export default function ProtectedDashboard({
  requiredRole,
}: DashboardProps) {

  // ================= CENTRALIZED AUTHENTICATION =================

  const {
    user,
    loading: authLoading,
    authenticated,
    logout: handleLogout,
  } = useAuth({
    required: true,
    requiredRole,
  });

  const userId = user?.id ?? null;

  // ================= PROFILE STATE =================

  const [mentorProfile, setMentorProfile] =
    useState<MentorProfile | null>(null);

  const [studentProfile, setStudentProfile] =
    useState<StudentProfile | null>(null);

  // ================= LOADING AND ERRORS =================

  const [dataLoading, setDataLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [profileError, setProfileError] =
    useState("");

  // ================= CONNECTION STATISTICS =================

  const [connectedCount, setConnectedCount] =
    useState<number | null>(null);

  const [pendingRequests, setPendingRequests] =
    useState<number | null>(null);

  const [statsError, setStatsError] =
    useState("");

  // ================= SESSION STATISTICS =================

  const [sessionStats, setSessionStats] =
    useState<SessionStats | null>(null);

  const [sessionStatsError, setSessionStatsError] =
    useState("");

  // ================= ACCOUNT VERIFICATION =================

  const [verifiedAccount, setVerifiedAccount] =
    useState<string | null>(null);

  const accountKey =
    userId === null
      ? null
      : `${requiredRole}:${userId}`;

  const loading =
    authLoading ||
    dataLoading ||
    (
      authenticated &&
      verifiedAccount !== accountKey &&
      !error
    );

  // ================= LOAD DASHBOARD DATA =================

  useEffect(() => {

    if (authLoading) return;

    if (!authenticated || userId === null) {

      const resetTimer = window.setTimeout(() => {

        setVerifiedAccount(null);

        setDataLoading(false);

      }, 0);

      return () => window.clearTimeout(resetTimer);

    }

    const controller = new AbortController();

    const options = {
      signal: controller.signal,
    };

    const rolePath = requiredRole.toLowerCase();

    function isAborted() {
      return controller.signal.aborted;
    }

    // ================= ACCESS ERROR HANDLING =================

    function handleAccessError(err: unknown) {

      if (
        err instanceof ApiError &&
        err.status === 401
      ) {

        handleLogout();

        return true;

      }

      if (
        err instanceof ApiError &&
        err.status === 403
      ) {

        setError(
          "You do not have permission to access this dashboard."
        );

        return true;

      }

      return false;

    }

    // ================= FETCH DASHBOARD =================

    async function loadDashboard() {

      setDataLoading(true);

      setVerifiedAccount(null);

      setError("");
      setProfileError("");
      setStatsError("");
      setSessionStatsError("");

      setMentorProfile(null);
      setStudentProfile(null);
      setConnectedCount(null);
      setPendingRequests(null);
      setSessionStats(null);

      try {

        // ================= VERIFY BACKEND ACCESS =================

        const verification = await apiGet<{
          userId: number | string;
        }>(
          `/api/${rolePath}/test`,
          options
        );

        if (isAborted()) return;

        if (
          String(verification.userId) !==
          String(userId)
        ) {

          handleLogout();

          return;

        }

        // ================= LOAD PROFILE =================

        try {

          if (requiredRole === "MENTOR") {

            const profile =
              await apiGet<MentorProfile>(
                "/api/mentor/profile",
                options
              );

            if (isAborted()) return;

            if (
              String(profile.userId) !==
              String(userId)
            ) {

              setError(
                "Profile ownership verification failed."
              );

              return;

            }

            setMentorProfile(profile);

          } else {

            const profile =
              await apiGet<StudentProfile>(
                "/api/student/profile",
                options
              );

            if (isAborted()) return;

            if (
              String(profile.userId) !==
              String(userId)
            ) {

              setError(
                "Profile ownership verification failed."
              );

              return;

            }

            setStudentProfile(profile);

          }

        } catch (err) {

          if (isAborted()) return;

          if (handleAccessError(err)) return;

          if (
            err instanceof ApiError &&
            err.status === 404
          ) {

            setMentorProfile(null);
            setStudentProfile(null);

          } else {

            setProfileError(
              "Unable to load your profile."
            );

          }

        }

        // ================= CONNECTION STATISTICS =================

        try {

          const stats =
            await apiGet<ConnectionStats>(
              `/api/${rolePath}/connections/stats`,
              options
            );

          if (isAborted()) return;

          if (requiredRole === "MENTOR") {

            setConnectedCount(
              stats.connectedStudents ?? null
            );

            setPendingRequests(
              stats.pendingRequests ?? null
            );

          } else {

            setConnectedCount(
              stats.connectedMentors ?? null
            );

          }

        } catch (err) {

          if (isAborted()) return;

          if (handleAccessError(err)) return;

          setStatsError(
            "Unable to load connection statistics."
          );

        }

        // ================= SESSION STATISTICS =================

        try {

          const stats =
            await apiGet<SessionStats>(
              `/api/${rolePath}/sessions/stats`,
              options
            );

          if (isAborted()) return;

          setSessionStats(stats);

        } catch (err) {

          if (isAborted()) return;

          if (handleAccessError(err)) return;

          setSessionStatsError(
            "Unable to load session statistics."
          );

        }

        // ================= ACCOUNT VERIFIED =================

        if (!isAborted()) {

          setVerifiedAccount(
            `${requiredRole}:${userId}`
          );

        }

      } catch (err) {

        if (isAborted()) return;

        if (handleAccessError(err)) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard."
        );

      } finally {

        if (!isAborted()) {

          setDataLoading(false);

        }

      }

    }

    const loadTimer = window.setTimeout(() => {

      void loadDashboard();

    }, 0);

    return () => {

      window.clearTimeout(loadTimer);

      controller.abort();

    };

  }, [
    authLoading,
    authenticated,
    userId,
    requiredRole,
    handleLogout,
  ]);

  // ================= LOADING SCREEN =================

  if (loading) {

    return (

      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

        <div className="text-center">

          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />

          <p className="text-indigo-400">

            Loading your dashboard...

          </p>

        </div>

      </main>

    );

  }

  // ================= ERROR SCREEN =================

  if (error) {

    return (

      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-6">

        <p className="text-red-400 text-center">

          {error}

        </p>

        <button
          type="button"
          onClick={handleLogout}
          className="bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg"
        >

          Back to Login

        </button>

      </main>

    );

  }

  // ================= AUTHENTICATION GUARD =================

  if (
    !authenticated || !user ||
    user.role !== requiredRole ||
    verifiedAccount !== accountKey
  ) {

    return null;

  }

  // ================= PROFILE INITIALS =================

  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // ================= MAIN DASHBOARD =================

  return (

    <main className="min-h-screen bg-slate-950 text-white">

      {/* ================= NAVIGATION BAR ================= */}

      <nav className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">

          MentorConnect

        </h1>

        <button
          type="button"
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg transition cursor-pointer"
        >

          Logout

        </button>

      </nav>

      {/* ================= DASHBOARD CONTENT ================= */}

      <section className="max-w-6xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">

          Welcome, {user.name}!

        </h2>

        <p className="text-slate-400 mt-2">

          {requiredRole === "MENTOR"
            ? "Manage your students and mentoring sessions."
            : "Connect with mentors and start learning."}

        </p>

        {/* ================= DASHBOARD BUTTONS ================= */}

        <div className="flex flex-wrap gap-3 mt-6 mb-6">

          {/* ================= STUDENT BUTTONS ================= */}

          {requiredRole === "STUDENT" && (

            <>

              <Link
                href="/student/mentors"
                className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                Find Mentors

              </Link>

              <Link
                href="/student/connections"
                className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                My Mentors

              </Link>

              <Link
                href="/student/sessions/book"
                className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                Book Session

              </Link>

              <Link
                href="/student/sessions"
                className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                My Sessions

              </Link>

            </>

          )}

          {/* ================= MENTOR BUTTONS ================= */}

          {requiredRole === "MENTOR" && (

            <>

              <Link
                href="/mentor/requests"
                className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition"
              >

                Received Requests

                {pendingRequests !== null &&
                  pendingRequests > 0 && (

                    <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs">

                      {pendingRequests}

                    </span>

                  )}

              </Link>

              <Link
                href="/mentor/connections"
                className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                My Students

              </Link>

              <Link
                href="/mentor/sessions"
                className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-semibold transition"
              >

                Manage Sessions

              </Link>

            </>

          )}

        </div>

        {/* ================= PROFILE CARD ================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-8">

          <div className="flex items-center justify-between mb-6">

            <h3 className="text-xl font-semibold">

              Your Profile

            </h3>

            {/* MENTOR PROFILE BUTTON */}

            {requiredRole === "MENTOR" && (

              <Link
                href="/mentor/profile"
                className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm transition"
              >

                {mentorProfile
                  ? "Edit Profile"
                  : profileError
                    ? "Open Profile"
                    : "Create Profile"}

              </Link>

            )}

            {/* STUDENT PROFILE BUTTON */}

            {requiredRole === "STUDENT" && (

              <Link
                href="/student/profile"
                className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm transition"
              >

                {studentProfile
                  ? "Edit Profile"
                  : profileError
                    ? "Open Profile"
                    : "Create Profile"}

              </Link>

            )}

          </div>

          {/* ================= PROFILE AVATAR ================= */}

          <div className="flex items-center gap-5 mb-6">

            <div className="w-20 h-20 shrink-0 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-3xl font-bold">

              {initials}

            </div>

            <div>

              <h3 className="text-2xl font-bold">

                {user.name}

              </h3>

              {mentorProfile && (

                <>

                  <p className="text-indigo-400 mt-1">

                    {mentorProfile.designation}

                  </p>

                  <p className="text-slate-400 text-sm mt-1">

                    {mentorProfile.company || "Independent"}

                  </p>

                </>

              )}

            </div>

          </div>

          {/* ================= BASIC ACCOUNT INFORMATION ================= */}

          <div className="space-y-3">

            <p>

              <span className="text-slate-400">

                User ID:{" "}

              </span>

              {user.id}

            </p>

            <p className="break-all">

              <span className="text-slate-400">

                Email:{" "}

              </span>

              {user.email}

            </p>

            <p>

              <span className="text-slate-400">

                Role:{" "}

              </span>

              <span className="bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full text-sm">

                {user.role}

              </span>

            </p>

          </div>

          {/* ================= MENTOR PROFILE ================= */}

          {requiredRole === "MENTOR" && mentorProfile && (

            <div className="border-t border-slate-800 mt-6 pt-6 space-y-6">

              {/* AVAILABILITY */}

              <div>

                <h4 className="text-slate-400 text-sm mb-2">

                  Availability

                </h4>

                <span
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                    mentorProfile.available
                      ? "bg-green-500/10 text-green-400"
                      : "bg-red-500/10 text-red-400"
                  }`}
                >

                  <span
                    className={`w-2 h-2 rounded-full ${
                      mentorProfile.available
                        ? "bg-green-400"
                        : "bg-red-400"
                    }`}
                  />

                  {mentorProfile.available
                    ? "Available for mentoring"
                    : "Currently unavailable"}

                </span>

              </div>

              {/* PROFESSIONAL BIO */}

              <div>

                <h4 className="text-lg font-semibold mb-2">

                  About Me

                </h4>

                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap break-words">

                  {mentorProfile.bio}

                </p>

              </div>

              {/* MENTOR SKILLS */}

              <div>

                <h4 className="text-lg font-semibold mb-3">

                  Skills

                </h4>

                <div className="flex flex-wrap gap-2">

                  {(mentorProfile.skills ?? "")
                    .split(",")
                    .map((skill) => skill.trim())
                    .filter(Boolean)
                    .map((skill, index) => (

                      <span
                        key={`${skill}-${index}`}
                        className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-4 py-2 rounded-lg text-sm break-all"
                      >

                        {skill}

                      </span>

                    ))}

                </div>

              </div>

              {/* PROFESSIONAL DETAILS */}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* EXPERIENCE */}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">

                    Experience

                  </p>

                  <p className="text-xl font-bold mt-2">

                    {mentorProfile.experience}{" "}

                    {mentorProfile.experience === 1
                      ? "Year"
                      : "Years"}

                  </p>

                </div>

                {/* DESIGNATION */}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">

                    Designation

                  </p>

                  <p className="text-lg font-semibold mt-2 break-words">

                    {mentorProfile.designation}

                  </p>

                </div>

                {/* COMPANY */}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">

                    Company

                  </p>

                  <p className="text-lg font-semibold mt-2 break-words">

                    {mentorProfile.company || "Not specified"}

                  </p>

                </div>

              </div>

            </div>

          )}

          {/* ================= STUDENT PROFILE ================= */}

          {requiredRole === "STUDENT" && studentProfile && (

            <div className="border-t border-slate-800 mt-6 pt-6 space-y-6">

              {/* STUDENT BIO */}

              <div>

                <h4 className="text-lg font-semibold mb-2">

                  About Me

                </h4>

                <p className="text-slate-300 whitespace-pre-wrap break-words">

                  {studentProfile.bio}

                </p>

              </div>

              {/* TECHNICAL SKILLS */}

              <div>

                <h4 className="text-lg font-semibold mb-3">

                  Technical Skills

                </h4>

                <div className="flex flex-wrap gap-2">

                  {(studentProfile.skills ?? "")
                    .split(",")
                    .map((skill) => skill.trim())
                    .filter(Boolean)
                    .map((skill, index) => (

                      <span
                        key={`${skill}-${index}`}
                        className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-4 py-2 rounded-lg text-sm break-all"
                      >

                        {skill}

                      </span>

                    ))}

                </div>

                {!studentProfile.skills?.trim() && (

                  <p className="text-slate-400 text-sm">

                    No skills added yet.

                  </p>

                )}

              </div>

              {/* EDUCATION AND EXPERIENCE LEVEL */}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* EDUCATION */}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">

                    Education

                  </p>

                  <p className="text-xl font-semibold mt-2 break-words">

                    {studentProfile.education}

                  </p>

                </div>

                {/* EXPERIENCE LEVEL */}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">

                    Experience Level

                  </p>

                  <p className="text-xl font-semibold mt-2 text-indigo-400">

                    {studentProfile.experienceLevel}

                  </p>

                </div>

              </div>

              {/* LEARNING GOALS */}

              <div>

                <h4 className="text-lg font-semibold mb-2">

                  Learning Goals

                </h4>

                <p className="text-slate-300 whitespace-pre-wrap break-words">

                  {studentProfile.learningGoals}

                </p>

              </div>

            </div>

          )}

          {/* ================= STUDENT PROFILE NOT CREATED ================= */}

          {requiredRole === "STUDENT" &&
            !studentProfile &&
            !profileError && (

              <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-5 mt-6">

                <h4 className="font-semibold text-indigo-300">

                  Complete Your Student Profile

                </h4>

                <p className="text-slate-400 text-sm mt-2">

                  Add your skills, education and learning goals.

                </p>

                <Link
                  href="/student/profile"
                  className="inline-block bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg mt-4 text-sm"
                >

                  Complete Profile

                </Link>

              </div>

            )}

          {/* ================= PROFILE ERROR ================= */}

          {profileError && (

            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-6"
            >

              <p className="text-red-400">

                {profileError}

              </p>

            </div>

          )}

          {/* ================= MENTOR PROFILE NOT CREATED ================= */}

          {requiredRole === "MENTOR" &&
            !mentorProfile &&
            !profileError && (

              <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-5 mt-6">

                <h4 className="font-semibold text-indigo-300">

                  Complete Your Mentor Profile

                </h4>

                <p className="text-slate-400 text-sm mt-2">

                  Add your professional information, skills
                  and experience so students can discover you.

                </p>

                <Link
                  href="/mentor/profile"
                  className="inline-block bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg mt-4 text-sm"
                >

                  Complete Profile

                </Link>

              </div>

            )}

        </div>

        {/* ================= CONNECTION STATISTICS ERROR ================= */}

        {statsError && (

          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-6"
          >

            <p className="text-red-400 text-sm">

              {statsError}

            </p>

          </div>

        )}

        {/* ================= SESSION STATISTICS ERROR ================= */}

        {sessionStatsError && (

          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-6 text-red-400 text-sm"
          >

            {sessionStatsError}

          </div>

        )}

        {/* ================= DASHBOARD STATISTICS ================= */}

        <div
          className={`grid grid-cols-1 md:grid-cols-2 gap-5 mt-8 ${
            requiredRole === "MENTOR"
              ? "lg:grid-cols-5"
              : "lg:grid-cols-4"
          }`}
        >

          {/* CONNECTED MENTORS / STUDENTS */}

          <Link
            href={
              requiredRole === "MENTOR"
                ? "/mentor/connections"
                : "/student/connections"
            }
            className="bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-xl p-6 transition"
          >

            <h3 className="text-slate-400">

              {requiredRole === "MENTOR"
                ? "Connected Students"
                : "Connected Mentors"}

            </h3>

            <p className="text-3xl font-bold text-green-400 mt-3">

              {connectedCount ?? "—"}

            </p>

            <p className="text-indigo-400 text-sm mt-3">

              View Connections

            </p>

          </Link>

          {/* PENDING REQUESTS - MENTOR ONLY */}

          {requiredRole === "MENTOR" && (

            <Link
              href="/mentor/requests"
              className="bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-xl p-6 transition"
            >

              <h3 className="text-slate-400">

                Pending Requests

              </h3>

              <p className="text-3xl font-bold text-yellow-400 mt-3">

                {pendingRequests ?? "—"}

              </p>

              <p className="text-indigo-400 text-sm mt-3">

                View Requests

              </p>

            </Link>

          )}

          {/* ================= SESSION STATISTICS ================= */}

          {([
            [
              "Pending Sessions",
              sessionStats?.pendingSessions,
              "text-yellow-400",
            ],
            [
              "Upcoming Sessions",
              sessionStats?.upcomingSessions,
              "text-green-400",
            ],
            [
              "Completed Sessions",
              sessionStats?.completedSessions,
              "text-blue-400",
            ],
          ] as const).map(([label, count, color]) => (

            <Link
              key={label}
              href={
                requiredRole === "MENTOR"
                  ? "/mentor/sessions"
                  : "/student/sessions"
              }
              className="bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-xl p-6 transition"
            >

              <h3 className="text-slate-400">

                {label}

              </h3>

              <p className={`text-3xl font-bold mt-3 ${color}`}>

                {count ?? "—"}

              </p>

              <p className="text-indigo-400 text-sm mt-3">

                View Sessions

              </p>

            </Link>

          ))}

        </div>

      </section>

    </main>

  );

}