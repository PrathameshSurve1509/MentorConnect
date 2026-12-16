"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type ExperienceLevel =
  | "BEGINNER"
  | "INTERMEDIATE"
  | "ADVANCED";

export default function StudentProfilePage() {

  const router = useRouter();

  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [education, setEducation] = useState("");
  const [learningGoals, setLearningGoals] = useState("");

  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>("BEGINNER");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");

  // Fetch Existing Student Profile

  useEffect(() => {

    const controller = new AbortController();

    const fetchProfile = async () => {

      const token = sessionStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/student/profile`,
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

        // Student has not created a profile yet

        if (response.status === 404) {
          setAuthorized(true);
          return;
        }

        if (!response.ok) {
          setError("Failed to load student profile.");
          return;
        }

        const data = await response.json();

        setBio(data.bio ?? "");
        setSkills(data.skills ?? "");
        setEducation(data.education ?? "");
        setLearningGoals(data.learningGoals ?? "");
        setExperienceLevel(data.experienceLevel ?? "BEGINNER");

        setAuthorized(true);

      } catch {

        if (!controller.signal.aborted) {
          setError("Cannot connect to backend server.");
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    };

    fetchProfile();

    return () => controller.abort();

  }, [router]);

  // Create or Update Student Profile

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {

    e.preventDefault();

    setSaving(true);
    setError("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      setSaving(false);
      return;
    }

    try {

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/student/profile`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            bio: bio.trim(),
            skills: skills.trim(),
            education: education.trim(),
            learningGoals: learningGoals.trim(),
            experienceLevel,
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
        router.replace("/login");
        return;
      }

      if (response.status === 400) {
        setError("Please enter valid profile details.");
        return;
      }

      if (!response.ok) {
        setError("Failed to save student profile.");
        return;
      }

      // Automatically return to dashboard

      router.replace("/student/dashboard");

    } catch {

      setError("Cannot connect to backend server.");

    } finally {

      setSaving(false);

    }
  };

  // Loading Screen

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

        <p className="text-indigo-400">
          Loading student profile...
        </p>

      </main>
    );
  }

  // Unauthorized or Failed Profile Load

  if (!authorized) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4">

        <p className="text-red-400">
          {error || "Unable to access student profile."}
        </p>

        <Link
          href="/login"
          className="bg-indigo-600 px-5 py-2 rounded-lg"
        >
          Back to Login
        </Link>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navigation Bar */}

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

      {/* Student Profile */}

      <section className="max-w-3xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          Student Profile
        </h2>

        <p className="text-slate-400 mt-2">
          Manage your personal information and learning goals.
        </p>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 mt-8">

          <form onSubmit={handleSave}>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="bg-red-500/10 border border-red-500 text-red-400 rounded-lg p-3 mb-5"
              >
                {error}
              </div>
            )}

            {/* Bio */}

            <label htmlFor="bio" className="block text-sm mb-2">
              About Me
            </label>

            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell mentors about yourself..."
              rows={4}
              maxLength={2000}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5"
            />

            {/* Skills */}

            <label htmlFor="skills" className="block text-sm mb-2">
              Technical Skills
            </label>

            <input
              id="skills"
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Java, HTML, CSS, JavaScript"
              maxLength={1000}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
            />

            <p className="text-xs text-slate-500 mt-2 mb-5">
              Separate each skill with a comma.
            </p>

            {/* Education */}

            <label htmlFor="education" className="block text-sm mb-2">
              Education
            </label>

            <input
              id="education"
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="B.Sc. IT, BCA, B.Tech..."
              maxLength={255}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5"
            />

            {/* Learning Goals */}

            <label htmlFor="learningGoals" className="block text-sm mb-2">
              Learning Goals
            </label>

            <textarea
              id="learningGoals"
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              placeholder="What do you want to learn?"
              rows={4}
              maxLength={2000}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5"
            />

            {/* Experience Level */}

            <label htmlFor="experienceLevel" className="block text-sm mb-2">
              Experience Level
            </label>

            <select
              id="experienceLevel"
              value={experienceLevel}
              onChange={(e) =>
                setExperienceLevel(e.target.value as ExperienceLevel)
              }
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-8"
            >

              <option value="BEGINNER">
                Beginner
              </option>

              <option value="INTERMEDIATE">
                Intermediate
              </option>

              <option value="ADVANCED">
                Advanced
              </option>

            </select>

            {/* Save Button */}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-3 font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving Profile..." : "Save Profile"}
            </button>

          </form>

        </div>

      </section>

    </main>
  );
}