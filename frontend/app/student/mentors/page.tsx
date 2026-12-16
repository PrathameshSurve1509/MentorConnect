"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Mentor {
  id: number;
  userId: number;
  name: string;
  bio: string;
  skills: string;
  experience: number;
  designation: string;
  company: string;
  available: boolean;
}

type ConnectionStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED";

interface Connection {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  message: string | null;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export default function MentorDiscoveryPage() {

  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [mentors, setMentors] = useState<Mentor[]>([]);

  const [connections, setConnections] =
    useState<Connection[]>([]);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [requestError, setRequestError] = useState("");

  const [selectedMentor, setSelectedMentor] =
    useState<Mentor | null>(null);

  const [message, setMessage] = useState("");

  // Load mentors and existing connection requests

  useEffect(() => {

    const controller = new AbortController();

    const loadData = async () => {

      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {

        const endpoint = query
          ? `/api/student/mentors/search?skill=${encodeURIComponent(query)}`
          : "/api/student/mentors";

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [mentorResponse, connectionResponse] =
          await Promise.all([

            fetch(`${API_URL}${endpoint}`, {
              headers,
              cache: "no-store",
              signal: controller.signal,
            }),

            fetch(`${API_URL}/api/student/connections`, {
              headers,
              cache: "no-store",
              signal: controller.signal,
            }),

          ]);

        if (
          mentorResponse.status === 401 ||
          connectionResponse.status === 401
        ) {

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");

          router.replace("/login");
          return;
        }

        if (
          mentorResponse.status === 403 ||
          connectionResponse.status === 403
        ) {

          router.replace("/login");
          return;
        }

        if (
          !mentorResponse.ok ||
          !connectionResponse.ok
        ) {

          setError("Unable to load mentors or connections.");
          return;
        }

        const mentorData: Mentor[] =
          await mentorResponse.json();

        const connectionData: Connection[] =
          await connectionResponse.json();

        if (!controller.signal.aborted) {

          setMentors(mentorData);
          setConnections(connectionData);

        }

      } catch {

        if (!controller.signal.aborted) {

          setError("Unable to connect to the backend.");

        }

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false);

        }

      }

    };

    loadData();

    return () => controller.abort();

  }, [router, query, API_URL]);

  // Search mentors

  const handleSearch = (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();
    setQuery(search.trim());

  };

  // Clear search

  const handleClear = () => {

    setSearch("");
    setQuery("");

  };

  // Get existing connection status

  const getConnectionStatus = (mentorId: number) => {

    return connections.find(
      (connection) => connection.mentorId === mentorId
    )?.status;

  };

  // Open request modal

  const openRequestModal = (mentor: Mentor) => {

    setSelectedMentor(mentor);
    setMessage("");
    setRequestError("");
    setSuccess("");

  };

  // Close request modal

  const closeRequestModal = () => {

    if (sending) return;

    setSelectedMentor(null);
    setMessage("");
    setRequestError("");

  };

  // Send connection request

  const handleSendRequest = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    if (!selectedMentor || sending) return;

    const token = sessionStorage.getItem("token");

    if (!token) {

      router.replace("/login");
      return;

    }

    setSending(true);
    setRequestError("");

    try {

      const response = await fetch(
        `${API_URL}/api/student/connections`,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            mentorId: selectedMentor.userId,
            message: message.trim(),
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

        setRequestError(
          "You are not authorized to send requests."
        );

        return;

      }

      if (response.status === 409) {

        setRequestError(
          "A connection request already exists."
        );

        // Refresh existing connection status

        const existingResponse = await fetch(
          `${API_URL}/api/student/connections`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (existingResponse.ok) {

          const existingConnections: Connection[] =
            await existingResponse.json();

          setConnections(existingConnections);

        }

        return;

      }

      if (response.status === 400) {

        setRequestError(
          "Invalid request or mentor is unavailable."
        );

        return;

      }

      if (response.status === 404) {

        setRequestError("Mentor profile not found.");
        return;

      }

      if (!response.ok) {

        setRequestError(
          "Unable to send connection request."
        );

        return;

      }

      const newConnection: Connection =
        await response.json();

      setConnections((previous) => [

        newConnection,

        ...previous.filter(
          (connection) =>
            connection.id !== newConnection.id
        ),

      ]);

      setSuccess(
        `Connection request sent to ${selectedMentor.name}!`
      );

      setSelectedMentor(null);
      setMessage("");

    } catch {

      setRequestError(
        "Unable to connect to the backend."
      );

    } finally {

      setSending(false);

    }

  };

  return (

    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navigation */}

      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <Link
          href="/student/dashboard"
          className="text-slate-300 hover:text-white text-sm"
        >
          Back to Dashboard
        </Link>

      </nav>

      <section className="max-w-6xl mx-auto px-6 py-10">

        <h2 className="text-3xl md:text-4xl font-bold">
          Find Your Mentor
        </h2>

        <p className="text-slate-400 mt-3">
          Discover experienced mentors and connect
          with them to start your learning journey.
        </p>

        {/* Success message */}

        {success && (

          <div
            role="status"
            className="mt-6 bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400"
          >
            {success}
          </div>

        )}

        {/* Search */}

        <form
          onSubmit={handleSearch}
          className="flex flex-wrap gap-3 mt-8"
        >

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Java, Spring Boot, React..."
            aria-label="Search mentors by skill"
            className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-5 py-3 outline-none focus:border-indigo-500"
          />

          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-semibold cursor-pointer"
          >
            Search
          </button>

          {(search || query) && (

            <button
              type="button"
              onClick={handleClear}
              className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl cursor-pointer"
            >
              Clear
            </button>

          )}

        </form>

        {/* Loading */}

        {loading && (

          <p className="text-center text-indigo-400 py-20">
            Finding mentors...
          </p>

        )}

        {/* Error */}

        {!loading && error && (

          <div className="mt-8 bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-red-400">
            {error}
          </div>

        )}

        {/* Results */}

        {!loading && !error && (

          <>

            <p className="text-slate-400 mt-8 mb-5">

              {mentors.length}{" "}
              {mentors.length === 1
                ? "mentor"
                : "mentors"} found

              {query && ` for "${query}"`}

            </p>

            {mentors.length === 0 && (

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">

                <h3 className="text-xl font-semibold">
                  No Mentors Found
                </h3>

                <p className="text-slate-400 mt-3">
                  Try searching for another technical skill.
                </p>

                <button
                  onClick={handleClear}
                  className="bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg mt-5 cursor-pointer"
                >
                  View All Mentors
                </button>

              </div>

            )}

            {/* Mentor Cards */}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

              {mentors.map((mentor) => {

                const status =
                  getConnectionStatus(mentor.userId);

                const initials = mentor.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")
                  .toUpperCase();

                return (

                  <div
                    key={mentor.id}
                    className="bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 flex flex-col transition"
                  >

                    <div className="w-16 h-16 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-2xl font-bold">
                      {initials}
                    </div>

                    <h3 className="text-xl font-bold mt-4 break-words">
                      {mentor.name}
                    </h3>

                    <p className="text-indigo-400 mt-1 break-words">
                      {mentor.designation}
                    </p>

                    <p className="text-slate-400 text-sm mt-1 break-words">
                      {mentor.company || "Independent"}
                    </p>

                    <div className="mt-4">

                      <span className="inline-flex items-center gap-2 bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-xs">

                        <span className="w-2 h-2 rounded-full bg-green-400" />

                        Available for mentoring

                      </span>

                    </div>

                    <p className="text-slate-300 mt-5">

                      <span className="font-semibold">
                        {mentor.experience}
                      </span>{" "}

                      {mentor.experience === 1
                        ? "year"
                        : "years"} of experience

                    </p>

                    <p className="text-slate-400 text-sm leading-relaxed mt-4 whitespace-pre-wrap break-words">
                      {mentor.bio}
                    </p>

                    <h4 className="font-semibold mt-5 mb-3">
                      Technical Skills
                    </h4>

                    <div className="flex flex-wrap gap-2 mb-6">

                      {(mentor.skills ?? "")
                        .split(",")
                        .map((skill) => skill.trim())
                        .filter(Boolean)
                        .map((skill, index) => (

                          <span
                            key={`${skill}-${index}`}
                            className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-3 py-1 rounded-lg text-xs break-all"
                          >
                            {skill}
                          </span>

                        ))}

                    </div>

                    {/* Connection Button */}

                    <div className="mt-auto pt-5 border-t border-slate-800">

                      {!status && (

                        <button
                          onClick={() =>
                            openRequestModal(mentor)
                          }
                          className="w-full bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-semibold transition cursor-pointer"
                        >
                          Send Request
                        </button>

                      )}

                      {status === "PENDING" && (

                        <button
                          disabled
                          className="w-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 py-3 rounded-xl font-semibold cursor-not-allowed"
                        >
                          Request Pending
                        </button>

                      )}

                      {status === "ACCEPTED" && (

                        <button
                          disabled
                          className="w-full bg-green-500/10 border border-green-500/30 text-green-400 py-3 rounded-xl font-semibold"
                        >
                          Connected
                        </button>

                      )}

                      {status === "REJECTED" && (

                        <button
                          disabled
                          className="w-full bg-red-500/10 border border-red-500/30 text-red-400 py-3 rounded-xl font-semibold"
                        >
                          Request Rejected
                        </button>

                      )}

                    </div>

                  </div>

                );

              })}

            </div>

          </>

        )}

      </section>

      {/* Connection Request Modal */}

      {selectedMentor && (

        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-title"
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-lg"
          >

            <h2
              id="request-title"
              className="text-2xl font-bold"
            >
              Send Connection Request
            </h2>

            <p className="text-slate-400 mt-2">
              Connect with{" "}
              <span className="text-indigo-400 font-semibold">
                {selectedMentor.name}
              </span>
            </p>

            <form
              onSubmit={handleSendRequest}
              className="mt-6"
            >

              <label
                htmlFor="connection-message"
                className="block text-sm font-medium mb-2"
              >
                Message (Optional)
              </label>

              <textarea
                id="connection-message"
                value={message}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
                maxLength={1000}
                rows={5}
                disabled={sending}
                placeholder="Hello, I would like to learn Java and Spring Boot from you..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 resize-none"
              />

              <p className="text-right text-xs text-slate-500 mt-2">
                {message.length}/1000
              </p>

              {requestError && (

                <div
                  role="alert"
                  className="mt-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm"
                >
                  {requestError}
                </div>

              )}

              <div className="flex gap-3 mt-6">

                <button
                  type="button"
                  onClick={closeRequestModal}
                  disabled={sending}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 py-3 rounded-xl font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={sending}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-semibold disabled:opacity-50"
                >
                  {sending
                    ? "Sending..."
                    : "Send Request"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </main>

  );

}