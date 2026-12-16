"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ConnectionRequest {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  message: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
}

export default function MentorRequestsPage() {

  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [requests, setRequests] =
    useState<ConnectionRequest[]>([]);

  const [loading, setLoading] = useState(true);

  const [processing, setProcessing] =
    useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [refresh, setRefresh] = useState(0);

  // Fetch received requests

  useEffect(() => {

    const controller = new AbortController();

    const loadRequests = async () => {

      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {

        const response = await fetch(
          `${API_URL}/api/mentor/connections`,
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
          setError("Unable to load requests.");
          return;
        }

        const data: ConnectionRequest[] =
          await response.json();

        if (!controller.signal.aborted) {
          setRequests(data);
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

    loadRequests();

    return () => controller.abort();

  }, [router, API_URL, refresh]);

  // Accept or reject request

  const updateRequest = async (
    requestId: number,
    status: "ACCEPTED" | "REJECTED"
  ) => {

    if (processing !== null) return;

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setProcessing(requestId);
    setError("");
    setSuccess("");

    try {

      const response = await fetch(
        `${API_URL}/api/mentor/connections/${requestId}`,
        {
          method: "PUT",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({ status }),
        }
      );

      if (response.status === 401) {

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        router.replace("/login");
        return;
      }

      if (response.status === 403) {

        setError("You cannot update this request.");
        return;
      }

      if (response.status === 409) {

        setError("This request has already been processed.");
        setRefresh((previous) => previous + 1);
        return;
      }

      if (!response.ok) {

        setError("Unable to update request.");
        return;
      }

      const updatedRequest: ConnectionRequest =
        await response.json();

      setRequests((previous) =>
        previous.map((request) =>
          request.id === requestId
            ? updatedRequest
            : request
        )
      );

      setSuccess(
        status === "ACCEPTED"
          ? "Connection request accepted successfully!"
          : "Connection request rejected successfully!"
      );

    } catch {

      setError("Unable to connect to the backend.");

    } finally {

      setProcessing(null);

    }

  };

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING"
  ).length;

  const acceptedCount = requests.filter(
    (request) => request.status === "ACCEPTED"
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "REJECTED"
  ).length;

  return (

    <main className="min-h-screen bg-slate-950 text-white">

      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <Link
          href="/mentor/dashboard"
          className="text-slate-300 hover:text-white text-sm"
        >
          Back to Dashboard
        </Link>

      </nav>

      <section className="max-w-6xl mx-auto px-6 py-10">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-3xl font-bold">
              Received Requests
            </h2>

            <p className="text-slate-400 mt-2">
              Manage connection requests from students.
            </p>

          </div>

          <button
            disabled={loading || processing !== null}
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl disabled:opacity-50"
          >
            Refresh
          </button>

        </div>

        {/* Statistics */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <p className="text-slate-400">
              Pending Requests
            </p>

            <h3 className="text-3xl font-bold text-yellow-400 mt-3">
              {pendingCount}
            </h3>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <p className="text-slate-400">
              Accepted Requests
            </p>

            <h3 className="text-3xl font-bold text-green-400 mt-3">
              {acceptedCount}
            </h3>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <p className="text-slate-400">
              Rejected Requests
            </p>

            <h3 className="text-3xl font-bold text-red-400 mt-3">
              {rejectedCount}
            </h3>

          </div>

        </div>

        {success && (

          <div className="mt-6 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4">
            {success}
          </div>

        )}

        {error && (

          <div className="mt-6 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4">
            {error}
          </div>

        )}

        {loading && (

          <p className="text-center text-indigo-400 py-16">
            Loading requests...
          </p>

        )}

        {!loading && !error && requests.length === 0 && (

          <div className="mt-8 bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">

            <h3 className="text-xl font-semibold">
              No Connection Requests
            </h3>

            <p className="text-slate-400 mt-3">
              Student connection requests will appear here.
            </p>

          </div>

        )}

        {/* Request Cards */}

        {!loading && (

          <div className="space-y-5 mt-8">

            {requests.map((request) => (

              <div
                key={request.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
              >

                <div className="flex flex-wrap items-center justify-between gap-4">

                  <div className="flex items-center gap-4">

                    <div className="w-14 h-14 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xl font-bold">

                      {request.studentName
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()}

                    </div>

                    <div>

                      <h3 className="text-xl font-bold">
                        {request.studentName}
                      </h3>

                      <p className="text-slate-400 text-sm">
                        Student ID: {request.studentId}
                      </p>

                    </div>

                  </div>

                  <span
                    className={`px-4 py-2 rounded-full text-sm font-semibold ${
                      request.status === "PENDING"
                        ? "bg-yellow-500/10 text-yellow-400"
                        : request.status === "ACCEPTED"
                          ? "bg-green-500/10 text-green-400"
                          : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {request.status}
                  </span>

                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mt-5">

                  <p className="text-slate-400 text-sm mb-2">
                    Connection Message
                  </p>

                  <p className="text-slate-200 whitespace-pre-wrap break-words">
                    {request.message || "No message provided."}
                  </p>

                </div>

                <p className="text-slate-500 text-sm mt-4">
                  Received:{" "}
                  {new Date(request.createdAt).toLocaleString()}
                </p>

                {request.status === "PENDING" && (

                  <div className="flex gap-3 mt-6">

                    <button
                      disabled={processing !== null}
                      onClick={() =>
                        updateRequest(request.id, "ACCEPTED")
                      }
                      className="flex-1 bg-green-600 hover:bg-green-700 py-3 rounded-xl font-semibold disabled:opacity-50"
                    >
                      {processing === request.id
                        ? "Processing..."
                        : "Accept"}
                    </button>

                    <button
                      disabled={processing !== null}
                      onClick={() =>
                        updateRequest(request.id, "REJECTED")
                      }
                      className="flex-1 bg-red-600 hover:bg-red-700 py-3 rounded-xl font-semibold disabled:opacity-50"
                    >
                      Reject
                    </button>

                  </div>

                )}

              </div>

            ))}

          </div>

        )}

      </section>

    </main>

  );

}