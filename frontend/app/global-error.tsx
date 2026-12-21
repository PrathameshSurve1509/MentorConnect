"use client";

import { useEffect } from "react";

// ================= GLOBAL ERROR PROPS =================

interface GlobalErrorProps {

  error: Error & {

    digest?: string;

  };

  reset: () => void;

}

// ================= GLOBAL ERROR PAGE =================

export default function GlobalError({

  error,

  reset,

}: GlobalErrorProps) {

  // ================= ERROR LOGGING =================

  useEffect(() => {

    console.error(
      "MentorConnect global error:",
      error
    );

  }, [error]);

  // ================= GLOBAL ERROR UI =================

  return (

    <html lang="en">

      <body
        style={{
          margin: 0,
          backgroundColor: "#020617",
          color: "#ffffff",
          fontFamily: "Arial, sans-serif",
        }}
      >

        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            boxSizing: "border-box",
          }}
        >

          <div
            style={{
              width: "100%",
              maxWidth: "420px",
              backgroundColor: "#0f172a",
              border: "1px solid #1e293b",
              borderRadius: "16px",
              padding: "32px",
              textAlign: "center",
              boxSizing: "border-box",
            }}
          >

            {/* APPLICATION NAME */}

            <h1
              style={{
                color: "#818cf8",
                fontSize: "24px",
                marginBottom: "24px",
              }}
            >

              MentorConnect

            </h1>

            {/* ERROR ICON */}

            <div
              aria-hidden="true"
              style={{
                fontSize: "48px",
                marginBottom: "16px",
              }}
            >

              ⚠️

            </div>

            {/* ERROR TITLE */}

            <h2
              style={{
                fontSize: "24px",
                marginBottom: "12px",
              }}
            >

              Application Error

            </h2>

            {/* ERROR MESSAGE */}

            <p
              role="alert"
              style={{
                color: "#94a3b8",
                lineHeight: 1.6,
                marginBottom: "24px",
              }}
            >

              MentorConnect encountered an unexpected
              error. Please try again or reload the
              application.

            </p>

            {/* ACTION BUTTONS */}

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >

              <button
                type="button"
                onClick={reset}
                style={{
                  backgroundColor: "#4f46e5",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  padding: "12px 20px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >

                Try Again

              </button>

              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  backgroundColor: "#1e293b",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  padding: "12px 20px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >

                Reload Application

              </button>

            </div>

          </div>

        </main>

      </body>

    </html>

  );

}