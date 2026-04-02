"use client";

import React from "react";

type Message = {
  id: string;
  text: string;
  username?: string;
  avatar?: string;
  time?: string;
  system?: boolean;
};

type MessageBubbleProps = {
  message: Message;
  isOwn: boolean;
  isCompact: boolean;
  timeLabel: string;
};

export default function MessageBubble({
  message,
  isOwn,
  isCompact,
  timeLabel,
}: MessageBubbleProps) {
  if (message.system) {
    return (
      <div className="py-3 text-center text-xs italic text-[var(--muted)]">
        {message.text}
      </div>
    );
  }

  return (
    <div
      className={`message-enter flex w-full gap-3 ${
        isOwn ? "justify-end" : "justify-start"
      }`}
    >
      {!isOwn && !isCompact ? (
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold"
          style={{ background: message.avatar || "#334155", color: "white" }}
        >
          {message.username?.[0]?.toUpperCase() || "?"}
        </div>
      ) : null}
      <div className={`max-w-[75%] ${isOwn ? "text-right" : "text-left"}`}>
        {!isCompact ? (
          <div
            className={`mb-1 flex items-center gap-2 text-xs text-[var(--muted)] ${
              isOwn ? "justify-end" : "justify-start"
            }`}
          >
            <span className="font-semibold text-[var(--text)]">
              {message.username}
            </span>
            <span className="font-mono">{timeLabel}</span>
          </div>
        ) : null}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-lg whitespace-pre-wrap ${
            isOwn
              ? "bg-[var(--accent)] text-white shadow-[0_0_20px_var(--accent-glow)]"
              : "border border-[var(--border)] bg-[var(--glass)] text-[var(--text)]"
          }`}
        >
          {message.text}
        </div>
        {isCompact ? (
          <div
            className={`mt-1 text-[11px] text-[var(--muted)] ${
              isOwn ? "text-right" : "text-left"
            }`}
          >
            <span className="font-mono">{timeLabel}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
