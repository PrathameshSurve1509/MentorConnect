"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Role = "MENTOR" | "STUDENT";

interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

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

interface DashboardProps {
  requiredRole: Role;
}

export default function ProtectedDashboard({
  requiredRole,
}: DashboardProps) {

  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);

  const [mentorProfile, setMentorProfile] =
    useState<MentorProfile | null>(null);

  const [studentProfile, setStudentProfile] =
    useState<StudentProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {

    const controller = new AbortController();

    const verifyUser = async () => {

      setLoading(true);
      setError("");
      setProfileError("");
      setUser(null);
      setMentorProfile(null);
      setStudentProfile(null);

      const token = sessionStorage.getItem("token");
      const storedUser = sessionStorage.getItem("user");

      if (!token || !storedUser) {
        router.replace("/login");
        return;
      }

      try {

        const parsedUser: User = JSON.parse(storedUser);

        const endpoint =
          requiredRole === "MENTOR"
            ? "/api/mentor/test"
            : "/api/student/test";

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
          setError("Unable to verify your account.");
          return;
        }

        const data = await response.json();

        if (
          parsedUser.role !== requiredRole ||
          String(parsedUser.id) !== String(data.userId)
        ) {

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");

          router.replace("/login");
          return;
        }

        // Fetch Mentor Profile

        if (requiredRole === "MENTOR") {

          try {

            const profileResponse = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}/api/mentor/profile`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                cache: "no-store",
                signal: controller.signal,
              }
            );

            if (profileResponse.status === 401) {

              sessionStorage.removeItem("token");
              sessionStorage.removeItem("user");

              router.replace("/login");
              return;
            }

            if (profileResponse.status === 403) {
              router.replace("/login");
              return;
            }

            if (profileResponse.ok) {

              const profileData: MentorProfile =
                await profileResponse.json();

              if (
                String(profileData.userId) !==
                String(parsedUser.id)
              ) {
                setError("Profile ownership verification failed.");
                return;
              }

              setMentorProfile(profileData);

            } else if (profileResponse.status === 404) {

              setMentorProfile(null);

            } else {

              setProfileError("Unable to load mentor profile.");

            }

          } catch {

            if (controller.signal.aborted) {
              return;
            }

            setProfileError("Unable to load mentor profile.");

          }
        }

        // Fetch Student Profile

        if (requiredRole === "STUDENT") {

          try {

            const profileResponse = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}/api/student/profile`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                cache: "no-store",
                signal: controller.signal,
              }
            );

            if (profileResponse.status === 401) {

              sessionStorage.removeItem("token");
              sessionStorage.removeItem("user");

              router.replace("/login");
              return;
            }

            if (profileResponse.status === 403) {
              router.replace("/login");
              return;
            }

            if (profileResponse.ok) {

              const profileData: StudentProfile =
                await profileResponse.json();

              if (
                String(profileData.userId) !==
                String(parsedUser.id)
              ) {
                setError("Profile ownership verification failed.");
                return;
              }

              setStudentProfile(profileData);

            } else if (profileResponse.status === 404) {

              setStudentProfile(null);

            } else {

              setProfileError("Unable to load student profile.");

            }

          } catch {

            if (controller.signal.aborted) {
              return;
            }

            setProfileError("Unable to load student profile.");

          }
        }

        if (!controller.signal.aborted) {
          setUser(parsedUser);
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

    verifyUser();

    return () => controller.abort();

  }, [router, requiredRole]);

  // Logout

  const handleLogout = () => {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    router.replace("/login");
  };

  // Loading Screen

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

        <p className="text-indigo-400">
          Loading your dashboard...
        </p>

      </main>
    );
  }

  // Error Screen

  if (error) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4">

        <p className="text-red-400">{error}</p>

        <button
          onClick={handleLogout}
          className="bg-indigo-600 px-5 py-2 rounded-lg"
        >
          Back to Login
        </button>

      </main>
    );
  }

  if (!user) {
    return null;
  }

  // Generate Profile Initials

  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navigation Bar */}

      <nav className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg transition cursor-pointer"
        >
          Logout
        </button>

      </nav>

      {/* Dashboard Content */}

      <section className="max-w-6xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          Welcome, {user.name}!
        </h2>

        <p className="text-slate-400 mt-2">
          {requiredRole === "MENTOR"
            ? "Manage your students and mentoring sessions."
            : "Connect with mentors and start learning."}
        </p>

        {/* Profile Card */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-8">

          <div className="flex items-center justify-between mb-6">

            <h3 className="text-xl font-semibold">
              Your Profile
            </h3>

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

          {/* Profile Avatar and Name */}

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

          {/* Basic Account Information */}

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

          {/* Mentor Professional Profile */}

          {requiredRole === "MENTOR" && mentorProfile && (

            <div className="border-t border-slate-800 mt-6 pt-6 space-y-6">

              {/* Availability */}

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

              {/* Professional Bio */}

              <div>

                <h4 className="text-lg font-semibold mb-2">
                  About Me
                </h4>

                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                  {mentorProfile.bio}
                </p>

              </div>

              {/* Skills */}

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

              {/* Professional Details */}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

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

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-slate-400 text-sm">
                    Designation
                  </p>

                  <p className="text-lg font-semibold mt-2 break-words">
                    {mentorProfile.designation}
                  </p>

                </div>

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

          {/* Student Profile Details */}
          {requiredRole === "STUDENT" && studentProfile && (
            <div className="border-t border-slate-800 mt-6 pt-6 space-y-6">
              <div>
                <h4 className="text-lg font-semibold mb-2">About Me</h4>
                <p className="text-slate-300 whitespace-pre-wrap break-words">{studentProfile.bio}</p>
              </div>
              <div>
                <h4 className="text-lg font-semibold mb-3">Technical Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {(studentProfile.skills ?? "").split(",").map(skill => skill.trim()).filter(Boolean).map((skill, index) => (
                    <span key={`${skill}-${index}`} className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-4 py-2 rounded-lg text-sm break-all">{skill}</span>
                  ))}
                </div>
                {!studentProfile.skills?.trim() && <p className="text-slate-400 text-sm">No skills added yet.</p>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <p className="text-slate-400 text-sm">Education</p>
                  <p className="text-xl font-semibold mt-2 break-words">{studentProfile.education}</p>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <p className="text-slate-400 text-sm">Experience Level</p>
                  <p className="text-xl font-semibold mt-2 text-indigo-400">{studentProfile.experienceLevel}</p>
                </div>
              </div>
              <div>
                <h4 className="text-lg font-semibold mb-2">Learning Goals</h4>
                <p className="text-slate-300 whitespace-pre-wrap break-words">{studentProfile.learningGoals}</p>
              </div>
            </div>
          )}

          {requiredRole === "STUDENT" && !studentProfile && !profileError && (
            <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-5 mt-6">
              <h4 className="font-semibold text-indigo-300">Complete Your Student Profile</h4>
              <p className="text-slate-400 text-sm mt-2">Add your skills, education and learning goals.</p>
              <Link href="/student/profile" className="inline-block bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg mt-4 text-sm">Complete Profile</Link>
            </div>
          )}

          {/* Profile Loading Error */}

          {profileError && (

            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-6">

              <p className="text-red-400">
                {profileError}
              </p>

            </div>

          )}

          {/* Mentor Profile Not Created */}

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

        {/* Dashboard Cards */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              {requiredRole === "MENTOR"
                ? "Total Students"
                : "Connected Mentors"}
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              Upcoming Sessions
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              Completed Sessions
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

        </div>

      </section>

    </main>
  );
}