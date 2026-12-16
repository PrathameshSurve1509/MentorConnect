"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function MentorProfilePage() {

  const router = useRouter();

  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState(0);
  const [designation, setDesignation] = useState("");
  const [company, setCompany] = useState("");
  const [available, setAvailable] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [authorized, setAuthorized] = useState(false);

  // Retrieve Existing Mentor Profile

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
          `${process.env.NEXT_PUBLIC_API_URL}/api/mentor/profile`,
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

        // New mentor without an existing profile

        if (response.status === 404) {
          setAuthorized(true);
          return;
        }

        if (!response.ok) {
          setError("Failed to load profile.");
          return;
        }

        const data = await response.json();

        setBio(data.bio ?? "");
        setSkills(data.skills ?? "");
        setExperience(data.experience ?? 0);
        setDesignation(data.designation ?? "");
        setCompany(data.company ?? "");
        setAvailable(data.available ?? true);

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

  // Create or Update Mentor Profile

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {

    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      setSaving(false);
      return;
    }

    try {

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/mentor/profile`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            bio: bio.trim(),
            skills: skills.trim(),
            experience,
            designation: designation.trim(),
            company: company.trim(),
            available,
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
        setError("Failed to save profile.");
        return;
      }

      setSuccess("Profile saved successfully!");
      router.replace("/mentor/dashboard");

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
          Loading profile...
        </p>

      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4">

        <p className="text-red-400">
          {error || "Unable to access profile."}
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
          href="/mentor/dashboard"
          className="text-slate-300 hover:text-white text-sm"
        >
          Back to Dashboard
        </Link>

      </nav>

      {/* Profile Section */}

      <section className="max-w-3xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          Mentor Profile
        </h2>

        <p className="text-slate-400 mt-2">
          Manage your professional information and expertise.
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

            {/* Success Message */}

            {success && (
              <div
                role="status"
                className="bg-green-500/10 border border-green-500 text-green-400 rounded-lg p-3 mb-5"
              >
                {success}
              </div>
            )}

            {/* Bio */}

            <label htmlFor="bio" className="block text-sm mb-2">
              Professional Bio
            </label>

            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell students about yourself..."
              rows={5}
              maxLength={2000}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5"
            />

            {/* Skills */}

            <label htmlFor="skills" className="block text-sm mb-2">
              Skills
            </label>

            <input
              id="skills"
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Java, Spring Boot, PostgreSQL"
              maxLength={1000}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
            />

            <p className="text-xs text-slate-500 mt-2 mb-5">
              Separate each skill with a comma.
            </p>

            {/* Experience and Designation */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">

              <div>

                <label htmlFor="experience" className="block text-sm mb-2">
                  Years of Experience
                </label>

                <input
                  id="experience"
                  type="number"
                  min={0}
                  max={70}
                  value={experience}
                  onChange={(e) => setExperience(Number(e.target.value))}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
                />

              </div>

              <div>

                <label htmlFor="designation" className="block text-sm mb-2">
                  Designation
                </label>

                <input
                  id="designation"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Senior Java Developer"
                  maxLength={255}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
                />

              </div>

            </div>

            {/* Company */}

            <label htmlFor="company" className="block text-sm mb-2">
              Company
            </label>

            <input
              id="company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Enter company name"
              maxLength={255}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-6"
            />

            {/* Availability */}

            <label className="flex items-center gap-3 mb-8 cursor-pointer">

              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="w-5 h-5 accent-indigo-600"
              />

              <span className="text-sm">
                Available for mentoring
              </span>

            </label>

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