"use client";

import React from "react";

type UserListProps = {
  users: string[];
};

const avatarColors = [
  "#7C3AED",
  "#22D3EE",
  "#F97316",
  "#10B981",
  "#F43F5E",
  "#FACC15",
  "#38BDF8",
  "#A855F7",
];

const hashUsername = (username: string) => {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % 1024;
  }
  return hash;
};

const avatarForUser = (username: string) => {
  const index = hashUsername(username) % avatarColors.length;
  return avatarColors[index];
};

export default function UserList({ users }: UserListProps) {
  return (
    <aside className="hidden w-56 shrink-0 border-l border-[var(--border)] bg-[var(--surface-soft)] px-5 py-6 md:block">
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
        Online ({users.length})
      </div>
      <div className="mt-5 space-y-3">
        {users.map((user) => (
          <div key={user} className="message-enter flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ background: avatarForUser(user) }}
            >
              {user[0]?.toUpperCase()}
            </div>
            <div className="flex-1 text-sm text-[var(--text)]">{user}</div>
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
        ))}
      </div>
    </aside>
  );
}
