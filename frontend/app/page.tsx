"use client";

import { useEffect, useState } from "react";

export default function Home() {

  const [status, setStatus] = useState("Connecting...");
  const [connected, setConnected] = useState(false);

  useEffect(() => {

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/test`)
      .then((response) => {

        if (!response.ok) {
          throw new Error("Connection failed");
        }

        return response.text();
      })
      .then((data) => {
        setStatus(data);
        setConnected(true);
      })
      .catch(() => {
        setStatus("Backend connection failed");
        setConnected(false);
      });

  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white">

      <div className="text-center p-10">

        <h1 className="text-5xl font-bold mb-4">
          Mentor Student Platform
        </h1>

        <p className="text-gray-400 text-lg mb-8">
          Learn, collaborate and grow together.
        </p>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

          <h2 className="text-xl font-semibold mb-4">
            Backend Status
          </h2>

          <p className={connected ? "text-green-400" : "text-yellow-400"}>
            {status}
          </p>

        </div>

      </div>

    </main>
  );
}