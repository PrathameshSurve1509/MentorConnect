"use client";

import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";

import type {
  ChatMessage,
} from "../hooks/useSessionChat";

// ================= COMPONENT PROPS =================

interface SessionChatProps {

  messages: ChatMessage[];

  currentUserId: number;

  connected: boolean;

  loading: boolean;

  error: string;

  disabled?: boolean;

  onSendMessage: (message: string) => boolean;

}

const MAX_MESSAGE_LENGTH = 4000;

// ================= CHAT COMPONENT =================

export default function SessionChat({

  messages,

  currentUserId,

  connected,

  loading,

  error,

  disabled = false,

  onSendMessage,

}: SessionChatProps) {

  const [message, setMessage] =
    useState("");

  const messagesContainerRef =
    useRef<HTMLDivElement>(null);

  const chatDisabled =
    disabled || !connected;

  // ================= AUTO SCROLL =================

  useEffect(() => {

    const container =
      messagesContainerRef.current;

    if (container) {

      container.scrollTop =
        container.scrollHeight;

    }

  }, [messages, loading]);

  // ================= FORMAT TIME =================

  function formatTime(createdAt: string) {

    return new Date(createdAt)
      .toLocaleTimeString([], {

        hour: "2-digit",

        minute: "2-digit",

      });

  }

  // ================= SEND MESSAGE =================

  function handleSend(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();

    if (chatDisabled || !message.trim()) {
      return;
    }

    const sent = onSendMessage(message);

    if (sent) {

      setMessage("");

    }

  }

  // ================= CHAT UI =================

  return (

    <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[550px]">

      {/* CHAT HEADER */}

      <div className="p-4 border-b border-slate-800">

        <div className="flex items-center justify-between">

          <h2 className="text-lg font-semibold text-white">

            Session Chat

          </h2>

          <div className="flex items-center gap-2">

            <span
              className={`w-2 h-2 rounded-full ${
                connected
                  ? "bg-green-500"
                  : "bg-yellow-500"
              }`}
            />

            <span className="text-xs text-slate-400">

              {connected
                ? "Connected"
                : "Disconnected"}

            </span>

          </div>

        </div>

        <p className="text-xs text-slate-400 mt-1">

          Private mentor-student conversation

        </p>

      </div>

      {/* ERROR MESSAGE */}

      {error && (

        <div className="bg-red-500/10 text-red-400 text-sm px-4 py-3">

          {error}

        </div>

      )}

      {/* CHAT MESSAGES */}

      <div

        ref={messagesContainerRef}

        className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4"

      >

        {/* LOADING HISTORY */}

        {loading && (

          <p className="text-center text-sm text-slate-400">

            Loading chat history...

          </p>

        )}

        {/* EMPTY CHAT */}

        {!loading && messages.length === 0 && (

          <div className="h-full flex flex-col items-center justify-center text-center">

            <span className="text-4xl mb-3">

              💬

            </span>

            <h3 className="text-slate-300 font-medium">

              No messages yet

            </h3>

            <p className="text-sm text-slate-500 mt-2">

              Start the conversation by saying hello!

            </p>

          </div>

        )}

        {/* MESSAGE BUBBLES */}

        {messages.map((chatMessage) => {

          const isOwnMessage =
            chatMessage.senderId === currentUserId;

          return (

            <div

              key={chatMessage.id}

              className={`flex flex-col ${
                isOwnMessage
                  ? "items-end"
                  : "items-start"
              }`}

            >

              {/* SENDER NAME */}

              <div className="flex items-center gap-2 mb-1">

                <span className="text-xs text-slate-400">

                  {isOwnMessage
                    ? "You"
                    : chatMessage.senderName}

                </span>

                {!isOwnMessage && (

                  <span className="text-[10px] text-indigo-400">

                    {chatMessage.senderRole}

                  </span>

                )}

              </div>

              {/* MESSAGE CONTENT */}

              <div

                className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                  isOwnMessage
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-slate-800 text-slate-200 rounded-bl-sm"
                }`}

              >

                {chatMessage.message}

              </div>

              {/* MESSAGE TIME */}

              <span className="text-[10px] text-slate-500 mt-1">

                {formatTime(chatMessage.createdAt)}

              </span>

            </div>

          );

        })}

      </div>

      {/* MESSAGE INPUT */}

      <form

        onSubmit={handleSend}

        className="p-4 border-t border-slate-800"

      >

        <div className="flex items-end gap-2">

          <textarea

            value={message}

            onChange={(event) =>
              setMessage(event.target.value)
            }

            onKeyDown={(event) => {

              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {

                event.preventDefault();

                event.currentTarget.form
                  ?.requestSubmit();

              }

            }}

            placeholder={
              chatDisabled
                ? "Chat unavailable..."
                : "Type a message..."
            }

            disabled={chatDisabled}

            maxLength={MAX_MESSAGE_LENGTH}

            rows={2}

            aria-label="Chat message"

            className="flex-1 min-w-0 resize-none bg-slate-800 border border-slate-700 rounded-xl px-3 py-3 text-sm text-white outline-none focus:border-indigo-500 disabled:opacity-50"

          />

          <button

            type="submit"

            disabled={
              chatDisabled ||
              !message.trim()
            }

            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl text-sm font-medium transition"

          >

            Send

          </button>

        </div>

        <div className="flex justify-between mt-2 gap-2">

          <span className="text-[10px] text-slate-500">

            Enter to send · Shift + Enter for new line

          </span>

          <span className="text-[10px] text-slate-500">

            {message.length}/{MAX_MESSAGE_LENGTH}

          </span>

        </div>

      </form>

    </section>

  );

}