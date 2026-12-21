"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";
import { MonacoBinding } from "y-monaco";

import type { editor } from "monaco-editor";
import type { Awareness } from "y-protocols/awareness";

// ================= COMPONENT OPTIONS =================

interface MonacoBindingOptions {

  document: Y.Doc | null;

  editorInstance: editor.IStandaloneCodeEditor | null;

  language: string;

  awareness?: Awareness | null;

  enabled?: boolean;

}

// ================= MAIN HOOK =================

export function useMonacoBinding({

  document,

  editorInstance,

  language,

  awareness = null,

  enabled = true,

}: MonacoBindingOptions) {

  const [bound, setBound] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {

    let binding: MonacoBinding | null = null;

    // ================= REMOVE EXISTING BINDING =================

    function destroyBinding() {

      if (binding) {

        binding.destroy();

        binding = null;

      }

    }

    // ================= CREATE BINDING =================

    function createBinding() {

      destroyBinding();

      setBound(false);

      setError("");

      if (!enabled || !document || !editorInstance) {

        return;

      }

      const model = editorInstance.getModel();

      if (!model) {

        return;

      }

      try {

        const sharedText = document.getText(
          `code:${language}`
        );

        binding = new MonacoBinding(

          sharedText,

          model,

          new Set([editorInstance]),

          awareness ?? undefined

        );

        setBound(true);

      } catch {

        setError(
          "Unable to connect collaborative code editor."
        );

      }

    }

    // ================= INITIAL BINDING =================

    const initializationTimer = window.setTimeout(
      createBinding,
      0
    );

    // ================= HANDLE MODEL CHANGES =================

    const modelListener =
      enabled && document && editorInstance
        ? editorInstance.onDidChangeModel(() => {

            window.clearTimeout(initializationTimer);

            createBinding();

          })
        : null;

    // ================= CLEANUP =================

    return () => {

      window.clearTimeout(initializationTimer);

      modelListener?.dispose();

      destroyBinding();

    };

  }, [

    document,

    editorInstance,

    language,

    awareness,

    enabled,

  ]);

// ================= RETURN HOOK =================

  return {

    bound,

    error,

  };
}