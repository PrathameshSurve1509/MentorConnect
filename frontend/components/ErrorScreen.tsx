"use client";

import { useRouter } from "next/navigation";

interface ErrorScreenProps {

  title?: string;

  message?: string;

  statusCode?: number;

  fullScreen?: boolean;

  onRetry?: () => void;

  backUrl?: string;

  backLabel?: string;

}

export default function ErrorScreen({

  title = "Something Went Wrong",

  message = "An unexpected error occurred. Please try again.",

  statusCode,

  fullScreen = true,

  onRetry,

  backUrl,

  backLabel = "Go Back",

}: ErrorScreenProps) {

  const router = useRouter();

  // ================= ERROR ICON =================

  function getErrorIcon() {

    switch (statusCode) {

      case 401:
      case 403:
        return "🔒";

      case 404:
        return "🔍";

      case 0:
        return "📡";

      default:
        return "⚠️";

    }

  }

  // ================= NAVIGATION =================

  function handleBack() {

    if (backUrl) {

      router.replace(backUrl);

    } else {

      router.back();

    }

  }

  // ================= ERROR SCREEN =================

  return (

    <div
      className={`${
        fullScreen
          ? "min-h-screen"
          : "min-h-[250px]"
      } bg-slate-950 text-white flex items-center justify-center p-6`}
    >

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-xl">

        {/* APPLICATION NAME */}

        <h1 className="text-xl font-bold text-indigo-400 mb-6">

          MentorConnect

        </h1>

        {/* ERROR ICON */}

        <div
          aria-hidden="true"
          className="text-5xl mb-4"
        >

          {getErrorIcon()}

        </div>

        {/* STATUS CODE */}

        {statusCode !== undefined && statusCode > 0 && (

          <div className="text-4xl font-bold text-red-400 mb-3">

            {statusCode}

          </div>

        )}

        {/* ERROR TITLE */}

        <h2 className="text-2xl font-bold mb-3">

          {title}

        </h2>

        {/* ERROR MESSAGE */}

        <p
          role="alert"
          className="text-slate-400 text-sm leading-relaxed mb-6"
        >

          {message}

        </p>

        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap items-center justify-center gap-3">

          {onRetry && (

            <button
              type="button"
              onClick={onRetry}
              className="bg-indigo-600 hover:bg-indigo-700 px-5 py-3 rounded-xl font-semibold transition"
            >

              Try Again

            </button>

          )}

          <button
            type="button"
            onClick={handleBack}
            className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl font-semibold transition"
          >

            {backLabel}

          </button>

        </div>

      </div>

    </div>

  );

}