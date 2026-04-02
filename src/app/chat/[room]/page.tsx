"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import MessageList from "@/components/MessageList";
import TypingIndicator from "@/components/TypingIndicator";
import UserList from "@/components/UserList";
import Toast from "@/components/Toast";
import { getSocket } from "@/lib/socket";

const ROOMS = ["General", "Music", "Gaming", "Random", "TicTacToe"];
const GAME_ROOM = "TicTacToe";

type Message = {
  id: string;
  text: string;
  username?: string;
  avatar?: string;
  time?: string;
  room?: string;
  system?: boolean;
};

type ToastItem = {
  id: string;
  message: string;
  variant: "join" | "leave";
};

export default function ChatRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomName = useMemo(() => {
    const raw = params.room as string;
    return decodeURIComponent(raw || "");
  }, [params.room]);
  const drawRoom = useMemo(() => `draw:${roomName}`, [roomName]);
  const isGameRoom = roomName === GAME_ROOM;

  const [username, setUsername] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [connection, setConnection] = useState<
    "connecting" | "connected" | "disconnected"
  >("connecting");
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [gameState, setGameState] = useState<{
    board: Array<"X" | "O" | null>;
    turn: "X" | "O";
    winner: "X" | "O" | "draw" | null;
    players: { X: string | null; O: string | null };
    ready: { X: boolean; O: boolean };
    inProgress: boolean;
    scores: { X: number; O: number; draws: number };
    history: Array<{ winner: "X" | "O" | "draw"; at: string }>;
  }>({
    board: Array(9).fill(null),
    turn: "X",
    winner: null,
    players: { X: null, O: null },
    ready: { X: false, O: false },
    inProgress: false,
    scores: { X: 0, O: 0, draws: 0 },
    history: [],
  });
  const [playerSymbol, setPlayerSymbol] = useState<"X" | "O" | null>(null);
  const [gameRole, setGameRole] = useState<"player" | "spectator" | null>(
    null,
  );

  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("chat_username");
    if (!stored) {
      router.push("/");
      return;
    }
    setUsername(stored);
  }, [router]);

  useEffect(() => {
    if (!username) return;

    let active = true;
    setLoading(true);
    setMessages([]);
    setUsers([]);
    setTypingUsers([]);
    setConnection("connecting");

    const socket = getSocket();
    socketRef.current = socket;

    const onConnect = () => setConnection("connected");
    const onDisconnect = () => setConnection("disconnected");

    const onRoomJoined = (payload: { messages: Message[]; users: string[] }) => {
      if (!active) return;
      setMessages(payload.messages || []);
      setUsers(payload.users || []);
      setUnreadCounts((prev) => ({ ...prev, [roomName]: 0 }));
      setLoading(false);
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 0);
    };

    const onNewMessage = (message: Message) => {
      setMessages((prev) => [...prev, message].slice(-50));
      if (message.room && message.room !== roomName) {
        setUnreadCounts((prev) => ({
          ...prev,
          [message.room as string]: (prev[message.room as string] || 0) + 1,
        }));
      } else {
        setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 0);
      }
    };

    const pushToast = (message: string, variant: "join" | "leave") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, 3000);
    };

    const onUserJoined = (payload: { username: string; userCount: number }) => {
      if (!payload?.username) return;
      setUsers((prev) =>
        prev.includes(payload.username) ? prev : [...prev, payload.username],
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-system-${Math.random().toString(36).slice(2, 6)}`,
          text: `${payload.username} joined the room`,
          time: new Date().toISOString(),
          system: true,
        },
      ]);
      pushToast(`${payload.username} joined ${roomName}`, "join");
    };

    const onUserLeft = (payload: { username: string; userCount: number }) => {
      if (!payload?.username) return;
      setUsers((prev) => prev.filter((user) => user !== payload.username));
      setTypingUsers((prev) => prev.filter((user) => user !== payload.username));
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-system-${Math.random().toString(36).slice(2, 6)}`,
          text: `${payload.username} left the room`,
          time: new Date().toISOString(),
          system: true,
        },
      ]);
      pushToast(`${payload.username} left ${roomName}`, "leave");
    };

    const onTypingUpdate = (payload: {
      username: string;
      isTyping?: boolean;
    }) => {
      if (!payload?.username || payload.username === username) return;

      if (payload.isTyping === false) {
        setTypingUsers((prev) => prev.filter((user) => user !== payload.username));
        return;
      }

      setTypingUsers((prev) =>
        prev.includes(payload.username) ? prev : [...prev, payload.username],
      );

      if (payload.isTyping === undefined) {
        setTimeout(() => {
          setTypingUsers((prev) =>
            prev.filter((user) => user !== payload.username),
          );
        }, 2200);
      }
    };

    const onGameState = (payload: {
      board: Array<"X" | "O" | null>;
      turn: "X" | "O";
      winner: "X" | "O" | "draw" | null;
      players: { X: string | null; O: string | null };
      ready?: { X: boolean; O: boolean };
      inProgress?: boolean;
      scores?: { X: number; O: number; draws: number };
      history?: Array<{ winner: "X" | "O" | "draw"; at: string }>;
    }) => {
      setGameState({
        board: payload.board || Array(9).fill(null),
        turn: payload.turn || "X",
        winner: payload.winner || null,
        players: payload.players || { X: null, O: null },
        ready: payload.ready || { X: false, O: false },
        inProgress: payload.inProgress || false,
        scores: payload.scores || { X: 0, O: 0, draws: 0 },
        history: payload.history || [],
      });
    };

    const onGameRole = (payload: {
      symbol: "X" | "O" | null;
      role: "player" | "spectator";
    }) => {
      if (payload?.role) {
        setGameRole(payload.role);
      }
      if (payload?.symbol) {
        setPlayerSymbol(payload.symbol);
      } else {
        setPlayerSymbol(null);
      }
      if (payload?.role === "spectator") {
        pushToast("Game room full — you are watching as a spectator.", "leave");
      }
    };

    const onGamePlayerLeft = (payload: { username: string }) => {
      if (payload?.username) {
        pushToast(`${payload.username} left the game`, "leave");
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room_joined", onRoomJoined);
    socket.on("new_message", onNewMessage);
    socket.on("user_joined", onUserJoined);
    socket.on("user_left", onUserLeft);
    socket.on("typing_update", onTypingUpdate);
    socket.on("game_state", onGameState);
    socket.on("game_role", onGameRole);
    socket.on("game_player_left", onGamePlayerLeft);

    fetch("/api/socket").then(() => {
      socket.emit("join_room", { username, room: roomName });
    });

    return () => {
      active = false;
      stopTyping();
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room_joined", onRoomJoined);
      socket.off("new_message", onNewMessage);
      socket.off("user_joined", onUserJoined);
      socket.off("user_left", onUserLeft);
      socket.off("typing_update", onTypingUpdate);
      socket.off("game_state", onGameState);
      socket.off("game_role", onGameRole);
      socket.off("game_player_left", onGamePlayerLeft);
    };
  }, [roomName, username]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const strokeColor = "#7C3AED";
    const strokeWeight = 3;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.clearRect(0, 0, rect.width, rect.height);
    };

    resize();
    window.addEventListener("resize", resize);

    const socket = getSocket();

    type DrawPayload = {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      color: string;
      weight: number;
    };

    const drawLine = (payload: DrawPayload) => {
      const rect = canvas.getBoundingClientRect();
      const x0 = payload.x0 * rect.width;
      const y0 = payload.y0 * rect.height;
      const x1 = payload.x1 * rect.width;
      const y1 = payload.y1 * rect.height;

      ctx.strokeStyle = payload.color;
      ctx.lineWidth = payload.weight;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    const handleRemoteDraw = (payload: DrawPayload) => {
      drawLine(payload);
    };

    socket.on("draw_line", handleRemoteDraw);

    const getRelativePos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) / rect.width,
        y: (clientY - rect.top) / rect.height,
      };
    };

    const emitDraw = (
      start: { x: number; y: number },
      end: { x: number; y: number },
    ) => {
      socket.emit("draw_line", {
        room: drawRoom,
        x0: start.x,
        y0: start.y,
        x1: end.x,
        y1: end.y,
        color: strokeColor,
        weight: strokeWeight,
      });
    };

    const startDraw = (clientX: number, clientY: number) => {
      isDrawingRef.current = true;
      lastPosRef.current = getRelativePos(clientX, clientY);
    };

    const moveDraw = (clientX: number, clientY: number) => {
      if (!isDrawingRef.current || !lastPosRef.current) return;
      const current = getRelativePos(clientX, clientY);
      emitDraw(lastPosRef.current, current);
      drawLine({
        x0: lastPosRef.current.x,
        y0: lastPosRef.current.y,
        x1: current.x,
        y1: current.y,
        color: strokeColor,
        weight: strokeWeight,
      });
      lastPosRef.current = current;
    };

    const endDraw = () => {
      isDrawingRef.current = false;
      lastPosRef.current = null;
    };

    const onMouseDown = (event: MouseEvent) => {
      startDraw(event.clientX, event.clientY);
    };

    const onMouseMove = (event: MouseEvent) => {
      moveDraw(event.clientX, event.clientY);
    };

    const onMouseUp = () => {
      endDraw();
    };

    const onTouchStart = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (!touch) return;
      startDraw(touch.clientX, touch.clientY);
    };

    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (!touch) return;
      moveDraw(touch.clientX, touch.clientY);
    };

    const onTouchEnd = () => {
      endDraw();
    };

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      socket.off("draw_line", handleRemoteDraw);
      endDraw();
    };
  }, [drawRoom]);

  useEffect(() => {
    setUnreadCounts((prev) => ({
      ...prev,
      [roomName]: 0,
    }));
    setGameState({
      board: Array(9).fill(null),
      turn: "X",
      winner: null,
      players: { X: null, O: null },
      ready: { X: false, O: false },
      inProgress: false,
      scores: { X: 0, O: 0, draws: 0 },
      history: [],
    });
    setPlayerSymbol(null);
    setGameRole(null);
  }, [roomName]);

  const stopTyping = () => {
    const socket = socketRef.current;
    if (!socket || !username) return;
    if (isTypingRef.current) {
      socket.emit("stop_typing", { room: roomName, username });
      isTypingRef.current = false;
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const emitTyping = () => {
    const socket = socketRef.current;
    if (!socket || !username) return;

    if (!isTypingRef.current) {
      socket.emit("typing", { room: roomName, username });
      isTypingRef.current = true;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 1400);
  };

  const handleSend = () => {
    const socket = socketRef.current;
    const trimmed = text.trim();
    if (!socket || !trimmed) return;

    socket.emit("send_message", { text: trimmed, room: roomName });
    setText("");
    stopTyping();

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleInput = (value: string) => {
    setText(value);
    emitTyping();
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const next = Math.min(textareaRef.current.scrollHeight, 96);
      textareaRef.current.style.height = `${next}px`;
    }
  };

  const handleRoomSelect = (room: string) => {
    if (room === roomName) return;
    setUnreadCounts((prev) => ({ ...prev, [room]: 0 }));
    router.push(`/chat/${encodeURIComponent(room)}`);
  };

  const handleGameMove = (index: number) => {
    const socket = socketRef.current;
    if (!socket || !isGameRoom) return;
    if (!playerSymbol || gameState.winner) return;
    if (!gameState.inProgress) return;
    if (gameState.turn !== playerSymbol) return;
    if (gameState.board[index]) return;
    socket.emit("make_move", { room: roomName, index });
  };

  const handleGameReset = () => {
    const socket = socketRef.current;
    if (!socket || !isGameRoom) return;
    if (!playerSymbol) return;
    socket.emit("reset_game", { room: roomName });
  };

  const handleReadyToggle = () => {
    const socket = socketRef.current;
    if (!socket || !isGameRoom || !playerSymbol) return;
    const isReady = gameState.ready[playerSymbol];
    socket.emit("game_ready", { room: roomName, ready: !isReady });
  };

  const handleLeave = () => {
    const socket = socketRef.current;
    stopTyping();
    if (socket) {
      socket.disconnect();
    }
    router.push("/");
  };

  const activeRoomLabel = ROOMS.includes(roomName) ? roomName : roomName;
  const hasBothPlayers = Boolean(gameState.players.X && gameState.players.O);
  const gameStatusLabel = gameState.winner
    ? gameState.winner === "draw"
      ? "Draw"
      : `${gameState.winner} wins`
    : !hasBothPlayers
      ? "Waiting for players"
      : gameState.inProgress
        ? `Turn: ${gameState.turn}`
        : "Waiting for ready";
  const gamePlayerLabel = playerSymbol
    ? `You are ${playerSymbol}`
    : gameRole === "spectator"
      ? "Spectator mode"
      : "Waiting for player slot";

  return (
    <div className="flex min-h-screen">
      <Sidebar
        rooms={ROOMS}
        activeRoom={activeRoomLabel}
        unreadCounts={unreadCounts}
        onSelectRoom={handleRoomSelect}
        username={username}
        onLeave={handleLeave}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="relative flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-soft)] px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-lg border border-[var(--border)] bg-[var(--glass)] px-3 py-2 text-xs text-[var(--text)] md:hidden"
            >
              Menu
            </button>
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold text-[var(--text)]">
                # {activeRoomLabel}
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--glass)] px-2 py-0.5 text-xs text-[var(--muted)]">
                {users.length} online
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connection === "connected"
                  ? "bg-emerald-400"
                  : connection === "connecting"
                    ? "bg-amber-400"
                    : "bg-rose-400"
              }`}
            />
            {connection === "connected"
              ? "Live"
              : connection === "connecting"
                ? "Connecting"
                : "Disconnected"}
          </div>
        </header>

        {connection === "disconnected" ? (
          <div className="bg-rose-500/10 px-6 py-2 text-xs text-rose-200">
            Disconnected. Trying to reconnect...
          </div>
        ) : null}

        <div className="flex flex-1">
          <div className="flex flex-1 flex-col">
            {isGameRoom ? (
              <div className="border-b border-[var(--border)] bg-[var(--surface-soft)] px-4 py-4 md:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text)]">
                      Tic Tac Toe Arena
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {gameStatusLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {playerSymbol ? (
                      <button
                        onClick={handleReadyToggle}
                        className="rounded-xl border border-[var(--border)] bg-[var(--glass)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
                      >
                        {gameState.ready[playerSymbol] ? "Unready" : "Ready"}
                      </button>
                    ) : null}
                    <button
                      onClick={handleGameReset}
                      className="rounded-xl border border-[var(--border)] bg-[var(--glass)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
                    >
                      Reset
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid max-w-sm grid-cols-3 gap-3">
                  {gameState.board.map((cell, index) => (
                    <button
                      key={`cell-${index}`}
                      onClick={() => handleGameMove(index)}
                      className={`flex aspect-square items-center justify-center rounded-2xl border border-[var(--border)] text-2xl font-semibold transition ${
                        cell
                          ? "bg-[var(--surface)] text-[var(--text)]"
                          : "bg-[var(--glass)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                      } ${
                        !gameState.inProgress || !playerSymbol
                          ? "opacity-60"
                          : ""
                      }`}
                    >
                      {cell || ""}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
                  <span>{gamePlayerLabel}</span>
                  <span>
                    X: {gameState.players.X || "Waiting"}{" "}
                    {gameState.ready.X ? "✓" : "…"} · O:{" "}
                    {gameState.players.O || "Waiting"}{" "}
                    {gameState.ready.O ? "✓" : "…"}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                  <span>Scores</span>
                  <span>X: {gameState.scores.X}</span>
                  <span>O: {gameState.scores.O}</span>
                  <span>Draws: {gameState.scores.draws}</span>
                </div>
                <div className="mt-3 text-xs text-[var(--muted)]">
                  Recent matches:
                </div>
                <div className="mt-2 space-y-1 text-xs text-[var(--muted)]">
                  {gameState.history.slice(0, 5).map((match, idx) => (
                    <div key={`match-${idx}`} className="flex justify-between">
                      <span>
                        {match.winner === "draw"
                          ? "Draw"
                          : `${match.winner} won`}
                      </span>
                      <span>
                        {new Date(match.at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                  {gameState.history.length === 0 ? (
                    <div>No matches yet.</div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="border-b border-[var(--border)] bg-[var(--surface-soft)] px-4 py-4 md:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[var(--text)]">
                    Shared Canvas
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    Draw with mouse or touch
                  </div>
                </div>
                <div className="mt-3">
                  <canvas
                    ref={canvasRef}
                    style={{ touchAction: "none" }}
                    className="h-56 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex-1 space-y-4 px-6 py-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`skeleton-${index}`}
                    className="h-16 w-full animate-pulse rounded-2xl bg-white/5"
                  />
                ))}
              </div>
            ) : (
              <MessageList
                messages={messages}
                currentUsername={username}
                bottomRef={bottomRef}
              />
            )}

            <TypingIndicator users={typingUsers} />

            <div className="border-t border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:px-6">
              <div className="flex items-end gap-3">
                <textarea
                  ref={textareaRef}
                  value={text}
                  rows={1}
                  onChange={(event) => handleInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSend();
                      return;
                    }
                    emitTyping();
                  }}
                  onBlur={stopTyping}
                  placeholder="Message the room..."
                  className="max-h-24 flex-1 resize-none rounded-2xl border border-[var(--border)] bg-[var(--glass)] px-4 py-3 text-sm text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-glow)]"
                />
                <button
                  onClick={handleSend}
                  className="rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_20px_var(--accent-glow)] transition hover:animate-pulse"
                >
                  Send
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[var(--muted)]">
                Press Enter to send, Shift + Enter for a new line.
              </p>
            </div>
          </div>

          <UserList users={users} />
        </div>
      </div>

      <div className="pointer-events-none fixed right-6 top-6 z-40 space-y-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} message={toast.message} variant={toast.variant} />
        ))}
      </div>
    </div>
  );
}
