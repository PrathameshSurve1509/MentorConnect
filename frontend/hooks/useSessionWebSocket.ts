"use client";

import { useEffect, useRef, useState } from "react";

import { Client, type IMessage } from "@stomp/stompjs";

import SockJS from "sockjs-client";

// ================= API CONFIGURATION =================

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080";

// ================= TYPES =================

type Channel =
  | "chat"
  | "code"
  | "signal"
  | "presence";

type ConnectionStatus =
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "ERROR";

type MessageHandler = (
  channel: Channel,
  payload: unknown
) => void;

// ================= MAIN HOOK =================

export function useSessionWebSocket(

  sessionId: number | null,

  enabled: boolean,

  onMessage?: MessageHandler

) {

  const clientRef = useRef<Client | null>(null);

  const handlerRef = useRef(onMessage);

  const [status, setStatus] =
    useState<ConnectionStatus>("DISCONNECTED");

  const [error, setError] = useState("");

  // ================= UPDATE MESSAGE HANDLER =================

  useEffect(() => {

    handlerRef.current = onMessage;

  }, [onMessage]);

  // ================= WEBSOCKET CONNECTION =================

  useEffect(() => {

    let disposed = false;

    let rejected = false;

    let activeClient: Client | null = null;

    const initializationTimer = window.setTimeout(() => {

      if (disposed) return;

      if (!sessionId || !enabled) {

        setStatus("DISCONNECTED");

        setError("");

        return;

      }

      const token = sessionStorage.getItem("token");

      if (!token) {

        setStatus("ERROR");

        setError("Authentication token not found.");

        return;

      }

      setStatus("CONNECTING");

      setError("");

      // ================= CREATE STOMP CLIENT =================

      const client = new Client({

        webSocketFactory: () =>
          new SockJS(`${API_URL}/ws`),

        connectHeaders: {

          Authorization: `Bearer ${token}`,

        },

        reconnectDelay: 5000,

        heartbeatIncoming: 10000,

        heartbeatOutgoing: 10000,

        connectionTimeout: 10000,

        debug: () => {},

      });

      activeClient = client;

      // ================= CONNECTION SUCCESS =================

      client.onConnect = () => {

        if (disposed || rejected) return;

        const channels: Channel[] = [

          "chat",

          "code",

          "signal",

          "presence",

        ];

        channels.forEach((channel) => {

          client.subscribe(

            `/topic/session/${sessionId}/${channel}`,

            (message: IMessage) => {

              if (disposed || rejected) return;

              try {

                handlerRef.current?.(

                  channel,

                  JSON.parse(message.body)

                );

              } catch {

                setError(
                  "Unable to process incoming message."
                );

              }

            }

          );

        });

        setStatus("CONNECTED");

        setError("");

      };

      // ================= STOMP ERROR =================

      client.onStompError = () => {

        if (disposed) return;

        rejected = true;

        setStatus("ERROR");

        setError(
          "WebSocket access rejected. Please rejoin the session."
        );

        void client.deactivate();

      };

      // ================= WEBSOCKET ERROR =================

      client.onWebSocketError = () => {

        if (disposed || rejected) return;

        setStatus("ERROR");

        setError(
          "WebSocket connection interrupted."
        );

      };

      // ================= CONNECTION CLOSED =================

      client.onWebSocketClose = () => {

        if (disposed || rejected) return;

        setStatus(

          client.active
            ? "CONNECTING"
            : "DISCONNECTED"

        );

      };

      // ================= ACTIVATE CLIENT =================

      clientRef.current = client;

      client.activate();

    }, 0);

    // ================= CLEANUP =================

    return () => {

      disposed = true;

      window.clearTimeout(initializationTimer);

      if (clientRef.current === activeClient) {

        clientRef.current = null;

      }

      if (activeClient) {

        void activeClient.deactivate();

      }

    };

  }, [sessionId, enabled]);

// ================= SEND MESSAGE =================

  function sendMessage(

    channel: Channel,

    payload: unknown

  ): boolean {

    const client = clientRef.current;

    if (

      !enabled ||

      !sessionId ||

      !client ||

      !client.connected

    ) {

      return false;

    }

    try {

      client.publish({

        destination:
          `/app/session/${sessionId}/${channel}`,

        body: JSON.stringify(payload),

      });

      return true;

    } catch {

      setError("Unable to send message.");

      return false;

    }

  }

  // ================= RETURN HOOK =================

  return {

    status,

    error,

    connected: enabled && sessionId !== null && status === "CONNECTED",

    sendMessage,

  };

}