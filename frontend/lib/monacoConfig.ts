"use client";

import { loader } from "@monaco-editor/react";

let initialization: Promise<unknown> | null = null;

export function initializeMonaco() {

  if (!initialization) {

    initialization = import("monaco-editor")
      .then((monaco) => {

        loader.config({ monaco });

        return monaco;

      })
      .catch((error) => {

        initialization = null;

        throw error;

      });
  }

  return initialization;
}