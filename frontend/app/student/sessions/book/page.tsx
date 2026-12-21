"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ConnectedMentor {
  id: number;
  mentorId: number;
  mentorName: string;
  status: string;
}

export default function BookSessionPage() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [mentors, setMentors] = useState<ConnectedMentor[]>([]);
  const [mentorId, setMentorId] = useState("");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadMentors = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/student/connections/accepted`,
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
          throw new Error("Failed to load connected mentors.");
        }

        const data: ConnectedMentor[] = await response.json();

        setMentors(data);

        const params = new URLSearchParams(window.location.search);
        const selectedMentorId = params.get("mentorId");

        if (
          selectedMentorId &&
          data.some(
            (mentor) =>
              String(mentor.mentorId) === selectedMentorId
          )
        ) {
          setMentorId(selectedMentorId);
        } else if (data.length === 1) {
          setMentorId(String(data[0].mentorId));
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

    loadMentors();

    return () => controller.abort();
  }, [API_URL, router]);

  const handleBooking = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!mentorId) {
      setError("Please select a mentor.");
      return;
    }

    if (!topic.trim()) {
      setError("Please enter a session topic.");
      return;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      setError("Please select valid session dates.");
      return;
    }

    if (start.getTime() <= Date.now()) {
      setError("Session start time must be in the future.");
      return;
    }

    if (end.getTime() <= start.getTime()) {
      setError("End time must be after start time.");
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setBooking(true);

    try {
      const response = await fetch(
        `${API_URL}/api/student/sessions`,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            mentorId: Number(mentorId),
            topic: topic.trim(),
            description: description.trim(),
            startTime: start.toISOString(),
            endTime: end.toISOString(),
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
        setError("You must be connected with this mentor.");
        return;
      }

      if (response.status === 409) {
        setError(
          "The mentor or student already has an approved session during this time."
        );
        return;
      }

      if (response.status === 400) {
        setError(
          "Invalid session details. Please check your date and time."
        );
        return;
      }

      if (!response.ok) {
        setError("Failed to book session. Please try again.");
        return;
      }

      setSuccess(
        "Session request sent successfully! Waiting for mentor approval."
      );

      setTopic("");
      setDescription("");
      setStartTime("");
      setEndTime("");
    } catch {
      setError(
        "Unable to connect to the backend. Please try again."
      );
    } finally {
      setBooking(false);
    }
  };

  const duration =
    startTime && endTime
      ? Math.round(
          (new Date(endTime).getTime() -
            new Date(startTime).getTime()) /
            60000
        )
      : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      <header className="border-b border-slate-800 bg-slate-900">

        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">

          <h1 className="text-2xl font-bold text-indigo-400">
            MentorConnect
          </h1>

          <Link
            href="/student/dashboard"
            className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition"
          >
            Back to Dashboard
          </Link>

        </div>

      </header>

      <div className="max-w-3xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          Book a Session
        </h2>

        <p className="text-slate-400 mt-2 mb-8">
          Schedule a one-on-one session with your mentor.
        </p>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/40 text-red-400 p-4 rounded-xl">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-500/10 border border-green-500/40 text-green-400 p-4 rounded-xl">

            <p>{success}</p>

            <Link
              href="/student/dashboard"
              className="inline-block mt-3 underline"
            >
              Return to Dashboard
            </Link>

          </div>
        )}

        {loading ? (

          <div className="text-center py-16 text-slate-400">
            Loading connected mentors...
          </div>

        ) : mentors.length === 0 ? (

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">

            <h3 className="text-xl font-semibold">
              No Connected Mentors
            </h3>

            <p className="text-slate-400 mt-3 mb-6">
              Connect with a mentor before booking a session.
            </p>

            <Link
              href="/student/mentors"
              className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl inline-block"
            >
              Find Mentors
            </Link>

          </div>

        ) : (

          <form
            onSubmit={handleBooking}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6"
          >

            <div>

              <label className="block mb-2 font-medium">
                Select Mentor
              </label>

              <select
                value={mentorId}
                onChange={(e) => setMentorId(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
              >

                <option value="">
                  Choose your mentor
                </option>

                {mentors.map((mentor) => (

                  <option
                    key={mentor.mentorId}
                    value={mentor.mentorId}
                  >
                    {mentor.mentorName}
                  </option>

                ))}

              </select>

            </div>

            <div>

              <label className="block mb-2 font-medium">
                Session Topic
              </label>

              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Spring Boot Dependency Injection"
                required
                maxLength={255}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
              />

            </div>

            <div>

              <label className="block mb-2 font-medium">
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What would you like to learn?"
                rows={4}
                maxLength={2000}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 resize-none"
              />

              <p className="text-sm text-slate-500 mt-1 text-right">
                {description.length}/2000
              </p>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>

                <label className="block mb-2 font-medium">
                  Start Date & Time
                </label>

                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 [color-scheme:dark]"
                />

              </div>

              <div>

                <label className="block mb-2 font-medium">
                  End Date & Time
                </label>

                <input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  min={startTime || undefined}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 [color-scheme:dark]"
                />

              </div>

            </div>

            <p className="text-sm text-slate-400">
              Date and time use your device&apos;s local timezone.
            </p>

            {duration > 0 && (

              <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-4 flex justify-between">

                <span className="text-indigo-300">
                  Session Duration
                </span>

                <span className="font-bold text-indigo-400">
                  {Math.floor(duration / 60)}h {duration % 60}m
                </span>

              </div>

            )}

            <button
              type="submit"
              disabled={booking}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed py-4 rounded-xl font-semibold transition"
            >

              {booking
                ? "Sending Session Request..."
                : "Send Session Request"}

            </button>

            <p className="text-center text-sm text-slate-400">
              Your session will be scheduled after mentor approval.
            </p>

          </form>

        )}

      </div>

    </main>
  );
}