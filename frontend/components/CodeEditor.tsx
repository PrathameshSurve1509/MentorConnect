"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import type { OnMount } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type { Awareness } from "y-protocols/awareness";
import type * as Y from "yjs";

import { initializeMonaco } from "../lib/monacoConfig";
import { useMonacoBinding } from "../hooks/useMonacoBinding";

// ================= MONACO INITIALIZATION =================

const Editor = dynamic(
  async () => {
    await initializeMonaco();

    const monacoModule = await import("@monaco-editor/react");

    return monacoModule.default;
  },
  {
    ssr: false,
    loading: () => (
      <div className="h-[450px] bg-[#1e1e1e] flex items-center justify-center text-slate-400">
        Loading Code Editor...
      </div>
    ),
  }
);

// ================= SUPPORTED LANGUAGES =================

const LANGUAGES = [
  { id: "java", name: "Java", file: "Main.java" },
  { id: "python", name: "Python", file: "main.py" },
  { id: "javascript", name: "JavaScript", file: "main.js" },
  { id: "typescript", name: "TypeScript", file: "main.ts" },
  { id: "c", name: "C", file: "main.c" },
  { id: "cpp", name: "C++", file: "main.cpp" },
];

// ================= DEFAULT CODE =================

const DEFAULT_CODES: Record<string, string> = {

  java: `public class Main {

    public static void main(String[] args) {

        System.out.println("Hello World");

    }

}`,

  python: `# Start coding here

print("Hello World")
`,

  javascript: `// Start coding here

console.log("Hello World");
`,

  typescript: `// Start coding here

const message: string = "Hello World";

console.log(message);
`,

  c: `#include <stdio.h>

int main() {

    printf("Hello World\\n");

    return 0;
}`,

  cpp: `#include <iostream>

using namespace std;

int main() {

    cout << "Hello World" << endl;

    return 0;
}`,

};

// ================= COMPONENT PROPS =================

interface CodeEditorProps {

  language?: string;

  readOnly?: boolean;

  document?: Y.Doc | null;

  awareness?: Awareness | null;

  collaborative?: boolean;

  onEditorMount?: OnMount;

  onCodeChange?: (code: string) => void;

  onLanguageChange?: (language: string) => void;

}

// ================= LANGUAGE VALIDATION =================

function isSupportedLanguage(language: unknown): language is string {

  return (
    typeof language === "string" &&
    LANGUAGES.some((item) => item.id === language)
  );

}

// ================= MAIN COMPONENT =================

export default function CodeEditor({

  language = "java",

  readOnly = false,

  document = null,

  awareness = null,

  collaborative = false,

  onEditorMount,

  onCodeChange,

  onLanguageChange,

}: CodeEditorProps) {

  const [selectedLanguage, setSelectedLanguage] =
    useState(
      isSupportedLanguage(language)
        ? language
        : "java"
    );

  const [codes, setCodes] = useState<
    Record<string, string>
  >({ ...DEFAULT_CODES });

  const [editorInstance, setEditorInstance] =
    useState<editor.IStandaloneCodeEditor | null>(
      null
    );

  const [lineCount, setLineCount] = useState(1);

  const code = codes[selectedLanguage] ?? "";

  const currentLanguage = LANGUAGES.find(
    (item) => item.id === selectedLanguage
  );

  // ================= COLLABORATIVE BINDING =================

  const { bound, error: bindingError } =
    useMonacoBinding({

      document,

      editorInstance,

      language: selectedLanguage,

      awareness,

      enabled: collaborative && !!document,

    });

  const editorReadOnly =
    readOnly ||
    (collaborative && (!document || !bound));

  // ================= SHARED LANGUAGE =================

  useEffect(() => {

    if (!collaborative || !document) return;

    const settings = document.getMap("settings");

    function synchronizeLanguage() {

      const sharedLanguage = settings.get("language");

      if (isSupportedLanguage(sharedLanguage)) {

        setSelectedLanguage(sharedLanguage);

      }

    }

    synchronizeLanguage();

    settings.observe(synchronizeLanguage);

    return () => {

      settings.unobserve(synchronizeLanguage);

    };

  }, [document, collaborative]);

  // ================= LANGUAGE CHANGE =================

  function handleLanguageChange(
    newLanguage: string
  ) {

    if (editorReadOnly) return;

    if (!isSupportedLanguage(newLanguage)) return;

    if (collaborative && document) {

      const settings = document.getMap("settings");

      settings.set("language", newLanguage);

    }

    setSelectedLanguage(newLanguage);

    onLanguageChange?.(newLanguage);

  }

  // ================= EDITOR MOUNT =================

  const handleEditorMount: OnMount = (
    mountedEditor,
    monaco
  ) => {

    setEditorInstance(mountedEditor);

    setLineCount(
      mountedEditor.getModel()?.getLineCount() ?? 1
    );

    onEditorMount?.(mountedEditor, monaco);

  };

  // ================= LINE COUNT =================

  useEffect(() => {

    if (!editorInstance) return;

    function updateLineCount() {

      setLineCount(
        editorInstance?.getModel()?.getLineCount() ?? 1
      );

    }

    updateLineCount();

    const contentListener =
      editorInstance.onDidChangeModelContent(
        updateLineCount
      );

    const modelListener =
      editorInstance.onDidChangeModel(
        updateLineCount
      );

    return () => {

      contentListener.dispose();

      modelListener.dispose();

    };

  }, [editorInstance]);

  // ================= CODE CHANGE =================

  function handleCodeChange(
    value: string | undefined
  ) {

    // Yjs owns the editor content in collaborative mode.

    if (collaborative || readOnly) return;

    const updatedCode = value ?? "";

    setCodes((previousCodes) => ({

      ...previousCodes,

      [selectedLanguage]: updatedCode,

    }));

    onCodeChange?.(updatedCode);

  }

  // ================= UI =================

  return (

    <div className="w-full overflow-hidden bg-[#1e1e1e]">

      {/* EDITOR HEADER */}

      <div className="bg-[#252526] border-b border-[#333333] px-4 py-3 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <span className="text-indigo-400">
            &lt;/&gt;
          </span>

          <h2 className="text-white font-semibold">
            Code Editor
          </h2>

          {collaborative && (

            <span
              className={`text-xs px-2 py-1 rounded-lg ${
                bound
                  ? "bg-green-500/10 text-green-400"
                  : "bg-yellow-500/10 text-yellow-400"
              }`}
            >

              {bound
                ? "● Shared Editor"
                : "● Preparing Editor..."}

            </span>

          )}

        </div>

        {/* LANGUAGE DROPDOWN */}

        <select

          value={selectedLanguage}

          disabled={editorReadOnly}

          aria-label="Programming language"

          onChange={(event) =>
            handleLanguageChange(
              event.target.value
            )
          }

          className="bg-[#333333] text-white border border-[#444444] rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500 disabled:opacity-50"

        >

          {LANGUAGES.map((item) => (

            <option
              key={item.id}
              value={item.id}
            >

              {item.name}

            </option>

          ))}

        </select>

      </div>

      {/* COLLABORATION ERROR */}

      {bindingError && (

        <div className="bg-red-500/10 border-b border-red-500/30 text-red-400 px-4 py-3 text-sm">

          {bindingError}

        </div>

      )}

      {/* FILE TAB */}

      <div className="bg-[#2d2d2d] px-4 py-2 border-b border-[#333333]">

        <span className="text-sm text-slate-300">

          📄 {currentLanguage?.file}

        </span>

      </div>

      {/* MONACO EDITOR */}

      <Editor

        height="450px"

        path={
          collaborative
            ? "collaborative/shared-code"
            : currentLanguage?.file
        }

        language={selectedLanguage}

        theme="vs-dark"

        value={
          collaborative
            ? undefined
            : code
        }

        defaultValue={
          collaborative
            ? ""
            : undefined
        }

        onChange={handleCodeChange}

        onMount={handleEditorMount}

        loading={
          <div className="text-slate-400">
            Loading editor...
          </div>
        }

        options={{

          automaticLayout: true,

          fontSize: 14,

          fontFamily:
            "Consolas, 'Courier New', monospace",

          lineNumbers: "on",

          minimap: {
            enabled: false,
          },

          scrollBeyondLastLine: false,

          wordWrap: "on",

          tabSize: 4,

          insertSpaces: true,

          autoIndent: "full",

          formatOnPaste: true,

          formatOnType: true,

          bracketPairColorization: {
            enabled: true,
          },

          autoClosingBrackets: "always",

          autoClosingQuotes: "always",

          suggestOnTriggerCharacters: true,

          quickSuggestions: true,

          folding: true,

          renderLineHighlight: "all",

          smoothScrolling: true,

          cursorBlinking: "smooth",

          readOnly: editorReadOnly,

          padding: {
            top: 16,
            bottom: 16,
          },

        }}

      />

      {/* STATUS BAR */}

      <div className="bg-[#007acc] text-white text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">

        <div className="flex items-center gap-3">

          <span>

            {editorReadOnly
              ? "Read Only"
              : "Editable"}

          </span>

          <span>
            {currentLanguage?.name}
          </span>

          <span>

            {collaborative
              ? "Collaborative"
              : "Local"}

          </span>

        </div>

        <div className="flex items-center gap-4">

          <span>
            Lines: {lineCount}
          </span>

          <span>Spaces: 4</span>

          <span>UTF-8</span>

        </div>

      </div>

    </div>

  );
}