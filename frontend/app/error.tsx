"use client";

import { useEffect } from "react";

import ErrorScreen from "../components/ErrorScreen";

// ================= ERROR PROPS =================

interface ErrorPageProps {

  error: Error & {

    digest?: string;

  };

  reset: () => void;

}

// ================= GLOBAL ROUTE ERROR =================

export default function ErrorPage({

  error,

  reset,

}: ErrorPageProps) {

  // ================= ERROR LOGGING =================

  useEffect(() => {

    console.error(
      "MentorConnect route error:",
      error
    );

  }, [error]);

  // ================= ERROR SCREEN =================

  return (

    <ErrorScreen

      title="Something Went Wrong"

      message="An unexpected error occurred while loading this page. Please try again."

      fullScreen={true}

      onRetry={reset}

      backUrl="/"

      backLabel="Go to Home"

    />

  );

}