"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import type * as Y from "yjs";

import {
  Awareness,
  encodeAwarenessUpdate,
  applyAwarenessUpdate,
} from "y-protocols/awareness";

// ================= TYPES =================

interface Participant {

  id: number;

  name: string;

  role: "MENTOR" | "STUDENT";

}

interface AwarenessOptions {

  document: Y.Doc | null;

  participant: Participant | null;

  connected: boolean;

  sendCollaborationMessage: (
    type: "AWARENESS",
    data: Uint8Array
  ) => boolean;

}

// ================= CONSTANTS =================

const REMOTE_ORIGIN = "remote-awareness";

const MENTOR_COLOR = "#6366f1";

const STUDENT_COLOR = "#22c55e";

// ================= MAIN HOOK =================

export function useCollaborationAwareness({

  document,

  participant,

  connected,

  sendCollaborationMessage,

}: AwarenessOptions) {

  const awarenessRef =
    useRef<Awareness | null>(null);

  const sendRef =
    useRef(sendCollaborationMessage);

  const connectedRef = useRef(connected);

  const [awareness, setAwareness] =
    useState<Awareness | null>(null);

  const [participantCount, setParticipantCount] =
    useState(0);

  const [error, setError] = useState("");

  const participantId = participant?.id;

  const participantName = participant?.name;

  const participantRole = participant?.role;

  // ================= UPDATE REFERENCES =================

  useEffect(() => {

    sendRef.current = sendCollaborationMessage;

    connectedRef.current = connected;

  }, [sendCollaborationMessage, connected]);

  // ================= INITIALIZE AWARENESS =================

  useEffect(() => {

    let cleanup: (() => void) | undefined;

    const initializationTimer = window.setTimeout(() => {

      if (
        !document ||
        participantId === undefined ||
        !participantName ||
        !participantRole
      ) {

        setAwareness(null);

        setParticipantCount(0);

        setError("");

        return;

      }

      const instance = new Awareness(document);

      awarenessRef.current = instance;

      setAwareness(instance);

      setError("");

      // ================= PARTICIPANT COLOR =================

      const color =
        participantRole === "MENTOR"
          ? MENTOR_COLOR
          : STUDENT_COLOR;

      // ================= LOCAL PARTICIPANT =================

      instance.setLocalStateField("user", {

        id: participantId,

        name: participantName,

        role: participantRole,

        color,

        colorLight: `${color}33`,

      });

      // ================= PARTICIPANT COUNT =================

      function updateParticipantCount() {

        setParticipantCount(
          instance.getStates().size
        );

      }

      // ================= BROADCAST AWARENESS =================

      function handleAwarenessUpdate(

        changes: {

          added: number[];

          updated: number[];

          removed: number[];

        },

        origin: unknown

      ) {

        updateParticipantCount();

        if (origin === REMOTE_ORIGIN) return;

        if (!connectedRef.current) return;

        const changedClients = [

          ...changes.added,

          ...changes.updated,

          ...changes.removed,

        ].filter(
          (clientId) =>
            clientId === instance.clientID
        );

        if (changedClients.length === 0) return;

        const update = encodeAwarenessUpdate(

          instance,

          changedClients

        );

        const sent = sendRef.current(

          "AWARENESS",

          update

        );

        if (!sent) {

          setError(
            "Unable to synchronize participant awareness."
          );

        }

      }

      instance.on(
        "update",
        handleAwarenessUpdate
      );

      updateParticipantCount();

      // ================= CLEANUP =================

      cleanup = () => {

        instance.setLocalState(null);

        instance.off(
          "update",
          handleAwarenessUpdate
        );

        instance.destroy();

        if (awarenessRef.current === instance) {

          awarenessRef.current = null;

        }

      };

    }, 0);

    return () => {

      window.clearTimeout(initializationTimer);

      cleanup?.();

    };

  }, [

    document,

    participantId,

    participantName,

    participantRole,

  ]);

// ================= BROADCAST LOCAL STATE =================

  const broadcastAwareness = useCallback(() => {

    const instance = awarenessRef.current;

    if (!instance || !connectedRef.current) {

      return;
    }

    const update = encodeAwarenessUpdate(

      instance,

      [instance.clientID]

    );

    const sent = sendRef.current(

      "AWARENESS",

      update

    );

    if (sent) {

      setError("");

    } else {

      setError(
        "Unable to broadcast participant information."
      );

    }

  }, []);

  // ================= CONNECTION AND RECONNECTION =================

  useEffect(() => {

    if (!connected || !awareness) {

      return;
    }

    const broadcastTimer = window.setTimeout(
      broadcastAwareness,
      0
    );

    return () => window.clearTimeout(broadcastTimer);

  }, [

    connected,

    awareness,

    broadcastAwareness,

  ]);

  // ================= RECEIVE REMOTE AWARENESS =================

  const handleRemoteAwareness = useCallback((

    data: Uint8Array

  ) => {

    const instance = awarenessRef.current;

    if (!instance) return;

    try {

      applyAwarenessUpdate(

        instance,

        data,

        REMOTE_ORIGIN

      );

      setParticipantCount(
        instance.getStates().size
      );

    } catch {

      setError(
        "Unable to process remote participant awareness."
      );

    }

  }, []);

  // ================= RETURN HOOK =================

  return {

    awareness,

    participantCount,

    error,

    broadcastAwareness,

    handleRemoteAwareness,

  };
}