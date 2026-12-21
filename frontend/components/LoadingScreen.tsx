"use client";

interface LoadingScreenProps {

  title?: string;

  message?: string;

  fullScreen?: boolean;

}

export default function LoadingScreen({

  title = "Loading...",

  message = "Please wait a moment.",

  fullScreen = true,

}: LoadingScreenProps) {

  return (

    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`${
        fullScreen
          ? "min-h-screen"
          : "min-h-[250px]"
      } bg-slate-950 text-white flex items-center justify-center p-6`}
    >

      <div className="text-center">

        {/* LOADING SPINNER */}

        <div
          aria-hidden="true"
          className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-5"
        />

        {/* APPLICATION NAME */}

        <h1 className="text-2xl font-bold text-indigo-400 mb-4">

          MentorConnect

        </h1>

        {/* LOADING TITLE */}

        <h2 className="text-xl font-semibold">

          {title}

        </h2>

        {/* LOADING MESSAGE */}

        <p className="text-slate-400 mt-2 text-sm">

          {message}

        </p>

      </div>

    </div>

  );

}