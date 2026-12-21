"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as Y from "yjs";

// ================= TYPES =================

type CollaborationType =
  | "SYNC_REQUEST"
  | "SYNC_RESPONSE"
  | "UPDATE"
  | "AWARENESS";

interface CollaborationMessage {
  type: CollaborationType;
  payload: string;
  senderId?: number;
}

interface CollaborativeEditorOptions {

  sessionId: number | null;

  connected: boolean;

  sendMessage: (
    channel: "code",
    payload: CollaborationMessage
  ) => boolean;

  onAwarenessMessage?: (
    data: Uint8Array,
    senderId?: number
  ) => void;

}

// ================= CONSTANTS =================

const REMOTE_ORIGIN = "remote";

const MAX_PAYLOAD_LENGTH = 48000;

// ================= BASE64 UTILITIES =================

function encodeBase64(data: Uint8Array): string {

  let binary = "";

  for (let i = 0; i < data.length; i++) {

    binary += String.fromCharCode(data[i]);

  }

  return btoa(binary);
}

function decodeBase64(data: string): Uint8Array {

  const binary = atob(data);

  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {

    bytes[i] = binary.charCodeAt(i);

  }

  return bytes;
}

// ================= MAIN HOOK =================

export function useCollaborativeEditor({

  sessionId,

  connected,

  sendMessage,

  onAwarenessMessage,

}: CollaborativeEditorOptions) {

  const documentRef = useRef<Y.Doc | null>(null);

  const sendMessageRef = useRef(sendMessage);

  const connectedRef = useRef(connected);

  const awarenessHandlerRef = useRef(
    onAwarenessMessage
  );

  const [document, setDocument] =
    useState<Y.Doc | null>(null);

  const [error, setError] = useState("");

  // ================= UPDATE REFERENCES =================

  useEffect(() => {

    sendMessageRef.current = sendMessage;

    connectedRef.current = connected;

    awarenessHandlerRef.current =
      onAwarenessMessage;

  }, [
    sendMessage,
    connected,
    onAwarenessMessage,
  ]);

  // ================= SEND COLLABORATION MESSAGE =================

  const sendCollaborationMessage = useCallback((

    type: CollaborationType,

    data: Uint8Array

  ): boolean => {

    if (!connectedRef.current) {

      return false;

    }

    const payload = encodeBase64(data);

    if (payload.length > MAX_PAYLOAD_LENGTH) {

      setError(
        "Collaboration payload is too large."
      );

      return false;
    }

    const sent = sendMessageRef.current("code", {

      type,

      payload,

    });

    if (!sent) {

      setError(
        "Unable to send collaboration update."
      );

    }

    return sent;

  }, []);

  // ================= CREATE YJS DOCUMENT =================

  useEffect(() => {

    let cleanup: (() => void) | undefined;

    const initializationTimer = window.setTimeout(() => {

      if (!sessionId) {

        setDocument(null);

        setError("");

        return;

      }

      const ydoc = new Y.Doc();

      documentRef.current = ydoc;

      // Create shared code documents

      ydoc.getText("code:java");

      ydoc.getText("code:python");

      ydoc.getText("code:javascript");

      ydoc.getText("code:typescript");

      ydoc.getText("code:c");

      ydoc.getText("code:cpp");

      // Shared editor settings

      ydoc.getMap("settings");

      // ================= LOCAL DOCUMENT UPDATE =================

      function handleDocumentUpdate(

        update: Uint8Array,

        origin: unknown

      ) {

        if (origin === REMOTE_ORIGIN) {

          return;

        }

        sendCollaborationMessage(

          "UPDATE",

          update

        );

      }

      ydoc.on("update", handleDocumentUpdate);

      setDocument(ydoc);

      setError("");

      // ================= CLEANUP =================

      cleanup = () => {

        ydoc.off("update", handleDocumentUpdate);

        if (documentRef.current === ydoc) {

          documentRef.current = null;

        }

        ydoc.destroy();

      };

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      cleanup?.();

    };

  }, [sessionId, sendCollaborationMessage]);

// ================= REQUEST SYNCHRONIZATION =================

  const requestSynchronization = useCallback(() => {

    const ydoc = documentRef.current;

    if (!ydoc || !connectedRef.current) {

      return;

    }

    const stateVector = Y.encodeStateVector(ydoc);

    sendCollaborationMessage(

      "SYNC_REQUEST",

      stateVector

    );

  }, [sendCollaborationMessage]);

  // ================= CONNECTION AND RECONNECTION =================

  useEffect(() => {

    if (!connected || !document) {

      return;

    }

    const synchronizationTimer = window.setTimeout(() => {

      if (
        !connectedRef.current ||
        documentRef.current !== document
      ) {

        return;

      }

      setError("");

      // Request updates from other participants

      requestSynchronization();

      // Share local state, including offline changes

      const localState =
        Y.encodeStateAsUpdate(document);

      sendCollaborationMessage(

        "UPDATE",

        localState

      );

    }, 0);

    return () => {

      window.clearTimeout(synchronizationTimer);

    };

  }, [

    connected,

    document,

    requestSynchronization,

    sendCollaborationMessage,

  ]);

// ================= RECEIVE REMOTE MESSAGE =================

  const handleRemoteMessage = useCallback((

    payload: unknown

  ) => {

    const ydoc = documentRef.current;

    if (!ydoc) return;

    if (!payload || typeof payload !== "object") {

      return;

    }

    const message =
      payload as Partial<CollaborationMessage>;

    if (

      typeof message.type !== "string" ||

      typeof message.payload !== "string" ||

      message.payload.length > MAX_PAYLOAD_LENGTH

    ) {

      return;

    }

    try {

      const data = decodeBase64(message.payload);

      switch (message.type) {

        // ================= SYNC REQUEST =================

        case "SYNC_REQUEST": {

          const update = Y.encodeStateAsUpdate(

            ydoc,

            data

          );

          sendCollaborationMessage(

            "SYNC_RESPONSE",

            update

          );

          break;
        }

        // ================= APPLY REMOTE UPDATE =================

        case "SYNC_RESPONSE":

        case "UPDATE": {

          Y.applyUpdate(

            ydoc,

            data,

            REMOTE_ORIGIN

          );

          break;
        }

        // ================= CURSOR AWARENESS =================

        case "AWARENESS": {

          awarenessHandlerRef.current?.(

            data,

            message.senderId

          );

          break;
        }

        default:

          break;
      }

    } catch {

      setError(

        "Unable to process collaboration message."

      );
    }

  }, [sendCollaborationMessage]);

  // ================= GET SHARED CODE =================

  const getSharedText = useCallback((

    language: string

  ): Y.Text | null => {

    const ydoc = documentRef.current;

    if (!ydoc) {

      return null;

    }

    return ydoc.getText(`code:${language}`);

  }, []);

  // ================= RETURN HOOK =================

  return {

    document,

    error,

    getSharedText,

    handleRemoteMessage,

    requestSynchronization,

    sendCollaborationMessage,

  };
}