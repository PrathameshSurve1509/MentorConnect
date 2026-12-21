"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080";

// ================= MESSAGE INTERFACE =================

export interface ChatMessage {
  id: number;
  sessionId: number;
  senderId: number;
  senderName: string;
  senderRole: "MENTOR" | "STUDENT";
  message: string;
  createdAt: string;
}

// ================= HOOK OPTIONS =================

interface SessionChatOptions {
  sessionId: number | null;

  connected: boolean;

  sendMessage: (
    channel: "chat",
    payload: { message: string }
  ) => boolean;
}

const MAX_MESSAGE_LENGTH = 4000;

// ================= VALIDATE MESSAGE =================

function isChatMessage(
  payload: unknown
): payload is ChatMessage {

  if (!payload || typeof payload !== "object") {
    return false;
  }

  const data = payload as Partial<ChatMessage>;

  return (
    typeof data.id === "number" &&
    typeof data.sessionId === "number" &&
    typeof data.senderId === "number" &&
    typeof data.senderName === "string" &&
    (
      data.senderRole === "MENTOR" ||
      data.senderRole === "STUDENT"
    ) &&
    typeof data.message === "string" &&
    typeof data.createdAt === "string" &&
    Number.isFinite(Date.parse(data.createdAt))
  );
}

// ================= MERGE MESSAGES =================

function mergeMessages(
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {

  const messageMap =
    new Map<number, ChatMessage>();

  [...existing, ...incoming].forEach(
    (message) => {

      messageMap.set(message.id, message);

    }
  );

  return Array.from(messageMap.values()).sort(
    (a, b) =>
      Date.parse(a.createdAt) -
      Date.parse(b.createdAt) ||
      a.id - b.id
  );
}

// ================= SESSION CHAT HOOK =================

export function useSessionChat({

  sessionId,

  connected,

  sendMessage,

}: SessionChatOptions) {

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  // ================= RESET SESSION CHAT =================

  useEffect(() => {

    const resetTimer = window.setTimeout(() => {

      setMessages((previous) =>
        previous.filter(
          (message) => message.sessionId === sessionId
        )
      );

      setError("");

      setLoading(false);

    }, 0);

    return () => {

      window.clearTimeout(resetTimer);

    };

  }, [sessionId]);

  // ================= LOAD CHAT HISTORY =================

  useEffect(() => {

    if (!sessionId || !connected) {

      const resetTimer = window.setTimeout(() => {

        setLoading(false);

      }, 0);

      return () => {

        window.clearTimeout(resetTimer);

      };

    }

    const controller = new AbortController();

    async function loadChatHistory() {

      if (controller.signal.aborted) return;

      setLoading(true);

      setError("");

      try {

        const token =
          sessionStorage.getItem("token");

        if (!token) {

          throw new Error(
            "Authentication required."
          );

        }

        const response = await fetch(

          `${API_URL}/api/sessions/${sessionId}/messages`,

          {
            method: "GET",

            headers: {
              Authorization: `Bearer ${token}`,
            },

            cache: "no-store",

            signal: controller.signal,
          }

        );

        if (response.status === 401) {

          throw new Error(
            "Your login has expired."
          );

        }

        if (response.status === 403) {

          throw new Error(
            "You cannot access this session chat."
          );

        }

        if (!response.ok) {

          throw new Error(
            "Unable to load chat history."
          );

        }

        const data: unknown =
          await response.json();

        if (!Array.isArray(data)) {

          throw new Error(
            "Invalid chat history response."
          );

        }

        const history = data
          .filter(isChatMessage)
          .filter(
            (message) =>
              message.sessionId === sessionId
          );

        if (!controller.signal.aborted) {

          setMessages((previous) =>
            mergeMessages(
              previous.filter(
                (message) =>
                  message.sessionId === sessionId
              ),
              history
            )
          );

        }

      } catch (err) {

        if (controller.signal.aborted) return;

        setError(

          err instanceof Error
            ? err.message
            : "Unable to load chat history."

        );

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false);

        }

      }

    }

    const initializationTimer = window.setTimeout(() => {

      void loadChatHistory();

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      controller.abort();

    };

  }, [sessionId, connected]);

// ================= RECEIVE LIVE MESSAGE =================

  const handleIncomingMessage = useCallback(

    (payload: unknown) => {

      if (!isChatMessage(payload)) {
        return;
      }

      if (payload.sessionId !== sessionId) {
        return;
      }

      setMessages((previous) =>
        mergeMessages(
          previous.filter(
            (message) => message.sessionId === sessionId
          ),
          [payload]
        )
      );

    },

    [sessionId]

  );

  // ================= SEND CHAT MESSAGE =================

  const sendChatMessage = useCallback(

    (message: string): boolean => {

      const content = message.trim();

      if (!content) {

        setError(
          "Message cannot be empty."
        );

        return false;

      }

      if (content.length > MAX_MESSAGE_LENGTH) {

        setError(
          "Message cannot exceed 4000 characters."
        );

        return false;

      }

      if (!sessionId || !connected) {

        setError(
          "Chat is disconnected. Please wait."
        );

        return false;

      }

      const sent = sendMessage(

        "chat",

        {
          message: content,
        }

      );

      if (!sent) {

        setError(
          "Unable to send message. Please try again."
        );

        return false;

      }

      setError("");

      return true;

    },

    [sessionId, connected, sendMessage]

  );

  // ================= RETURN HOOK DATA =================

  return {

    messages: messages.filter(
      (message) => message.sessionId === sessionId
    ),

    loading,

    error,

    connected,

    sendChatMessage,

    handleIncomingMessage,

  };

}