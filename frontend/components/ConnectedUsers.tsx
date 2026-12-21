"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Role = "MENTOR" | "STUDENT";

interface Connection {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  message: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  role: Role;
}

export default function ConnectedUsers({ role }: Props) {

  const router = useRouter();

  const [connections, setConnections] =
    useState<Connection[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isStudent = role === "STUDENT";

  useEffect(() => {

    const controller = new AbortController();

    const loadConnections = async () => {

      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {

        const endpoint = isStudent
          ? "/api/student/connections/accepted"
          : "/api/mentor/connections/accepted";

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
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
          setError("Unable to load connections.");
          return;
        }

        const data: Connection[] =
          await response.json();

        if (!controller.signal.aborted) {
          setConnections(data);
        }

      } catch {

        if (!controller.signal.aborted) {
          setError("Unable to connect to backend.");
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    };

    loadConnections();

    return () => controller.abort();

  }, [router, isStudent]);

  return (

    <main className="min-h-screen bg-slate-950 text-white">

      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <Link
          href={
            isStudent
              ? "/student/dashboard"
              : "/mentor/dashboard"
          }
          className="text-slate-300 hover:text-white text-sm"
        >
          Back to Dashboard
        </Link>

      </nav>

      <section className="max-w-6xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          {isStudent ? "My Mentors" : "My Students"}
        </h2>

        <p className="text-slate-400 mt-3">
          {isStudent
            ? "View your connected mentors and book mentoring sessions."
            : "View your connected students."}
        </p>

        {loading && (

          <p className="text-indigo-400 text-center py-16">
            Loading connections...
          </p>

        )}

        {error && (

          <div className="mt-6 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4">
            {error}
          </div>

        )}

        {!loading && !error && (

          <>

            <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl p-6">

              <p className="text-slate-400">
                {isStudent
                  ? "Connected Mentors"
                  : "Connected Students"}
              </p>

              <h3 className="text-4xl font-bold text-green-400 mt-3">
                {connections.length}
              </h3>

            </div>

            {connections.length === 0 && (

              <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">

                <h3 className="text-xl font-semibold">
                  No Connections Yet
                </h3>

                <p className="text-slate-400 mt-3">
                  Accepted connections will appear here.
                </p>

                <Link
                  href={
                    isStudent
                      ? "/student/mentors"
                      : "/mentor/requests"
                  }
                  className="inline-block bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl mt-5"
                >
                  {isStudent
                    ? "Find Mentors"
                    : "View Requests"}
                </Link>

              </div>

            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">

              {connections.map((connection) => {

                const name = isStudent
                  ? connection.mentorName
                  : connection.studentName;

                const userId = isStudent
                  ? connection.mentorId
                  : connection.studentId;

                const initials = name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")
                  .toUpperCase();

                return (

                  <div
                    key={connection.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
                  >

                    <div className="w-16 h-16 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-2xl font-bold">
                      {initials}
                    </div>

                    <h3 className="text-xl font-bold mt-4">
                      {name}
                    </h3>

                    <p className="text-slate-400 text-sm mt-2">
                      User ID: {userId}
                    </p>

                    <p className="text-indigo-400 mt-2">
                      {isStudent ? "Mentor" : "Student"}
                    </p>

                    <div className="mt-4">

                      <span className="bg-green-500/10 border border-green-500/30 text-green-400 px-4 py-2 rounded-full text-sm">
                        Connected
                      </span>

                    </div>

                    <p className="text-slate-400 text-sm mt-6">
                      Connected since:{" "}
                      {new Date(
                        connection.updatedAt
                      ).toLocaleDateString()}
                    </p>

                    <div className="border-t border-slate-800 mt-5 pt-5">

                      <p className="text-slate-400 text-sm mb-2">
                        Connection Message
                      </p>

                      <p className="text-slate-200 text-sm whitespace-pre-wrap break-words">
                        {connection.message ||
                          "No message provided."}
                      </p>

                    </div>

                    {/* Book Session Button */}

                    {isStudent && (

                      <Link
                        href={`/student/sessions/book?mentorId=${connection.mentorId}`}
                        className="block w-full mt-5 bg-indigo-600 hover:bg-indigo-700 text-center px-5 py-3 rounded-xl font-semibold transition"
                      >
                        Book Session
                      </Link>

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