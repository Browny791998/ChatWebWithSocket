"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const ROOMS = ["General", "Music", "Gaming", "Random", "TicTacToe"];

export default function Home() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(ROOMS[0]);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("chat_username");
    if (stored) {
      setUsername(stored);
    }
  }, []);

  const handleJoin = () => {
    const trimmed = username.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError("Username must be 2–20 characters.");
      return;
    }
    setError("");
    localStorage.setItem("chat_username", trimmed);
    router.push(`/chat/${encodeURIComponent(selectedRoom)}`);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <main className="glass w-full max-w-xl rounded-3xl px-8 py-10 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft-strong)] text-xl font-semibold text-[var(--text)] shadow-[0_0_20px_var(--accent-glow)]">
            N
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[var(--text)]">
              Nebula Chat
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Join a room and start talking in real time.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-2">
          <label className="text-sm font-medium text-[var(--muted)]">
            Username
          </label>
          <input
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              if (error) setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleJoin();
              }
            }}
            placeholder="Enter your username"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[var(--text)] placeholder:text-[var(--muted)] outline-none transition focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-glow)]"
          />
          {error ? (
            <p className="text-sm text-rose-400">{error}</p>
          ) : null}
        </div>

        <div className="mt-8">
          <div className="text-sm font-medium text-[var(--muted)]">Rooms</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ROOMS.map((room) => (
              <button
                key={room}
                onClick={() => setSelectedRoom(room)}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                  selectedRoom === room
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] shadow-[0_0_18px_var(--accent-glow)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                }`}
              >
                {room}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleJoin}
          className="mt-8 w-full rounded-2xl bg-[var(--accent)] px-6 py-4 text-base font-semibold text-white shadow-[0_12px_25px_var(--accent-glow)] transition hover:translate-y-[-1px] hover:shadow-[0_18px_35px_var(--accent-glow)]"
        >
          Join Room
        </button>
      </main>
    </div>
  );
}
