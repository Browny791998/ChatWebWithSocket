"use client";

import React from "react";

type TypingIndicatorProps = {
  users: string[];
};

export default function TypingIndicator({ users }: TypingIndicatorProps) {
  if (!users.length) return null;

  const label =
    users.length === 1
      ? `${users[0]} is typing...`
      : `${users.slice(0, 2).join(" and ")} are typing...`;

  return (
    <div className="flex items-center gap-3 px-6 pb-4 text-xs text-[var(--muted)]">
      <div className="flex items-center gap-1">
        <span className="dot-bounce h-2 w-2 rounded-full bg-[var(--muted)]" />
        <span className="dot-bounce h-2 w-2 rounded-full bg-[var(--muted)]" />
        <span className="dot-bounce h-2 w-2 rounded-full bg-[var(--muted)]" />
      </div>
      <span>{label}</span>
    </div>
  );
}
