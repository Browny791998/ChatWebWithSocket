"use client";

import React from "react";

type SidebarProps = {
  rooms: string[];
  activeRoom: string;
  unreadCounts: Record<string, number>;
  onSelectRoom: (room: string) => void;
  username: string;
  onLeave: () => void;
  isOpen: boolean;
  onClose: () => void;
};

export default function Sidebar({
  rooms,
  activeRoom,
  unreadCounts,
  onSelectRoom,
  username,
  onLeave,
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <>
      <button
        type="button"
        aria-label="Close sidebar"
        onClick={onClose}
        className={`fixed inset-0 z-20 bg-black/60 backdrop-blur-sm transition md:hidden ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`glass fixed left-0 top-0 z-30 flex h-full w-64 flex-col px-5 py-6 transition md:static md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft-strong)] text-lg font-semibold text-[var(--text)] shadow-[0_0_16px_var(--accent-glow)]">
            N
          </div>
          <div>
            <p className="text-base font-semibold text-[var(--text)]">
              Nebula Chat
            </p>
            <p className="text-xs text-[var(--muted)]">Real-time rooms</p>
          </div>
        </div>

        <div className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Rooms
        </div>
        <div className="mt-4 space-y-2">
          {rooms.map((room) => {
            const unread = unreadCounts[room] || 0;
            const isActive = room === activeRoom;
            return (
              <button
                key={room}
                onClick={() => {
                  onSelectRoom(room);
                  onClose();
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] shadow-[0_0_18px_var(--accent-glow)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                }`}
              >
                <span># {room}</span>
                {unread > 0 ? (
                  <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-semibold text-white shadow-[0_0_10px_var(--accent-glow)]">
                    {unread}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text)]">
                {username}
              </p>
              <p className="text-xs text-[var(--muted)]">Online</p>
            </div>
          </div>
          <button
            onClick={onLeave}
            className="mt-3 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
          >
            Leave
          </button>
        </div>
      </aside>
    </>
  );
}
