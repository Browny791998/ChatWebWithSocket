import { Server } from "socket.io";

const rooms = {};
const gameRooms = {};
const GAME_ROOM = "TicTacToe";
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

const getRoom = (name) => {
  if (!rooms[name]) {
    rooms[name] = { messages: [], users: new Map() };
  }
  return rooms[name];
};

const getGameRoom = (name) => {
  if (!gameRooms[name]) {
    gameRooms[name] = {
      board: Array(9).fill(null),
      players: new Map(),
      spectators: new Map(),
      turn: "X",
      winner: null,
      ready: { X: false, O: false },
      inProgress: false,
      scores: { X: 0, O: 0, draws: 0 },
      history: [],
    };
  }
  return gameRooms[name];
};

const getPlayersSnapshot = (gameRoom) => {
  const snapshot = { X: null, O: null };
  for (const player of gameRoom.players.values()) {
    snapshot[player.symbol] = player.username;
  }
  return snapshot;
};

const getGameSnapshot = (gameRoom) => ({
  board: gameRoom.board,
  turn: gameRoom.turn,
  winner: gameRoom.winner,
  players: getPlayersSnapshot(gameRoom),
  ready: gameRoom.ready,
  inProgress: gameRoom.inProgress,
  scores: gameRoom.scores,
  history: gameRoom.history,
});

const calculateWinner = (board) => {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((cell) => cell)) {
    return "draw";
  }
  return null;
};

const hashUsername = (username) => {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % 1024;
  }
  return hash;
};

const avatarForUser = (username) => {
  const index = hashUsername(username) % avatarColors.length;
  return avatarColors[index];
};

const makeMessage = ({ text, username, room }) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  text,
  username,
  avatar: avatarForUser(username),
  time: new Date().toISOString(),
  room,
});

const handleLeave = (socket, roomName) => {
  const roomState = rooms[roomName];
  if (!roomState) return;

  const username = roomState.users.get(socket.id);
  roomState.users.delete(socket.id);

  if (username) {
    socket.to(roomName).emit("user_left", {
      username,
      userCount: roomState.users.size,
    });
  }
};

const handleGameLeave = (socket, roomName, io) => {
  if (roomName !== GAME_ROOM) return;
  const gameRoom = gameRooms[roomName];
  if (!gameRoom) return;

  const player = gameRoom.players.get(socket.id);
  if (player) {
    gameRoom.players.delete(socket.id);
    gameRoom.board = Array(9).fill(null);
    gameRoom.turn = "X";
    gameRoom.winner = null;
    gameRoom.inProgress = false;
    gameRoom.ready = { X: false, O: false };

    io.to(roomName).emit("game_player_left", {
      username: player.username,
      symbol: player.symbol,
    });
  } else if (gameRoom.spectators.has(socket.id)) {
    gameRoom.spectators.delete(socket.id);
  }

  io.to(roomName).emit("game_state", getGameSnapshot(gameRoom));
};

export default function handler(req, res) {
  if (!res.socket.server.io) {
    const io = new Server(res.socket.server);
    res.socket.server.io = io;

    io.on("connection", (socket) => {
      socket.on("join_room", ({ username, room }) => {
        if (!username || !room) return;

        const isGameRoom = room === GAME_ROOM;
        const previousRoom = socket.data.room;
        const previousDrawRoom = socket.data.drawRoom;
        if (previousRoom && previousRoom !== room) {
          handleLeave(socket, previousRoom);
          handleGameLeave(socket, previousRoom, io);
          socket.leave(previousRoom);
        }
        if (previousDrawRoom && previousDrawRoom !== `draw:${room}`) {
          socket.leave(previousDrawRoom);
        }

        const roomState = getRoom(room);
        const drawRoom = `draw:${room}`;
        socket.data.username = username;
        socket.data.room = room;
        socket.data.drawRoom = drawRoom;

        socket.join(room);
        socket.join(drawRoom);
        roomState.users.set(socket.id, username);

        socket.emit("room_joined", {
          messages: roomState.messages.slice(-50),
          users: Array.from(new Set(roomState.users.values())),
        });

        socket.to(room).emit("user_joined", {
          username,
          userCount: roomState.users.size,
        });

        if (isGameRoom) {
          const gameRoom = getGameRoom(room);
          if (!gameRoom.players.has(socket.id)) {
            if (gameRoom.players.size < 2) {
              gameRoom.spectators.delete(socket.id);
              const taken = new Set(
                Array.from(gameRoom.players.values()).map((player) => player.symbol),
              );
              const symbol = taken.has("X") ? "O" : "X";
              gameRoom.players.set(socket.id, { username, symbol });
              socket.data.gameSymbol = symbol;
              socket.emit("game_role", { symbol, role: "player" });
            } else {
              gameRoom.spectators.set(socket.id, username);
              socket.data.gameSymbol = null;
              socket.emit("game_role", { symbol: null, role: "spectator" });
            }
          } else {
            const existing = gameRoom.players.get(socket.id);
            if (existing?.symbol) {
              gameRoom.spectators.delete(socket.id);
              socket.data.gameSymbol = existing.symbol;
              socket.emit("game_role", { symbol: existing.symbol, role: "player" });
            }
          }

          io.to(room).emit("game_state", getGameSnapshot(gameRoom));
        }
      });

      socket.on("send_message", ({ text, room }) => {
        const trimmed = (text || "").trim();
        const username = socket.data.username;
        const roomName = room || socket.data.room;
        if (!trimmed || !username || !roomName) return;

        const roomState = getRoom(roomName);
        const message = makeMessage({ text: trimmed, username, room: roomName });

        roomState.messages.push(message);
        if (roomState.messages.length > 50) {
          roomState.messages = roomState.messages.slice(-50);
        }

        io.to(roomName).emit("new_message", message);
      });

      socket.on("typing", ({ room, username }) => {
        const roomName = room || socket.data.room;
        const name = username || socket.data.username;
        if (!roomName || !name) return;

        socket.to(roomName).emit("typing_update", {
          username: name,
          isTyping: true,
        });
      });

      socket.on("stop_typing", ({ room, username }) => {
        const roomName = room || socket.data.room;
        const name = username || socket.data.username;
        if (!roomName || !name) return;

        socket.to(roomName).emit("typing_update", {
          username: name,
          isTyping: false,
        });
      });

      socket.on("game_ready", ({ room, ready }) => {
        const roomName = room || socket.data.room;
        if (roomName !== GAME_ROOM) return;

        const gameRoom = getGameRoom(roomName);
        const player = gameRoom.players.get(socket.id);
        if (!player) return;

        gameRoom.ready[player.symbol] = Boolean(ready);

        if (gameRoom.ready.X && gameRoom.ready.O) {
          gameRoom.board = Array(9).fill(null);
          gameRoom.turn = "X";
          gameRoom.winner = null;
          gameRoom.inProgress = true;
        } else {
          gameRoom.inProgress = false;
        }

        io.to(roomName).emit("game_state", getGameSnapshot(gameRoom));
      });

      socket.on("make_move", ({ room, index }) => {
        const roomName = room || socket.data.room;
        if (roomName !== GAME_ROOM) return;

        const gameRoom = getGameRoom(roomName);
        const player = gameRoom.players.get(socket.id);
        if (!player || gameRoom.winner) return;
        if (!gameRoom.inProgress || !gameRoom.ready.X || !gameRoom.ready.O)
          return;
        if (typeof index !== "number" || index < 0 || index > 8) return;
        if (gameRoom.board[index]) return;
        if (gameRoom.turn !== player.symbol) return;

        gameRoom.board[index] = player.symbol;
        const winner = calculateWinner(gameRoom.board);
        gameRoom.winner = winner;
        if (!winner) {
          gameRoom.turn = gameRoom.turn === "X" ? "O" : "X";
        } else {
          gameRoom.inProgress = false;
          gameRoom.ready = { X: false, O: false };
          if (winner === "draw") {
            gameRoom.scores.draws += 1;
          } else if (winner === "X") {
            gameRoom.scores.X += 1;
          } else if (winner === "O") {
            gameRoom.scores.O += 1;
          }
          gameRoom.history.unshift({ winner, at: new Date().toISOString() });
          gameRoom.history = gameRoom.history.slice(0, 10);
        }

        io.to(roomName).emit("game_state", getGameSnapshot(gameRoom));
      });

      socket.on("reset_game", ({ room }) => {
        const roomName = room || socket.data.room;
        if (roomName !== GAME_ROOM) return;

        const gameRoom = getGameRoom(roomName);
        gameRoom.board = Array(9).fill(null);
        gameRoom.turn = "X";
        gameRoom.winner = null;
        gameRoom.inProgress = false;
        gameRoom.ready = { X: false, O: false };

        io.to(roomName).emit("game_state", getGameSnapshot(gameRoom));
      });

      socket.on("draw_line", ({ room, x0, y0, x1, y1, color, weight }) => {
        const roomName = room || socket.data.drawRoom || socket.data.room;
        if (!roomName) return;
        if (
          [x0, y0, x1, y1].some((value) => typeof value !== "number") ||
          Number.isNaN(x0) ||
          Number.isNaN(y0) ||
          Number.isNaN(x1) ||
          Number.isNaN(y1)
        ) {
          return;
        }

        socket.to(roomName).emit("draw_line", {
          x0,
          y0,
          x1,
          y1,
          color,
          weight,
        });
      });

      socket.on("disconnect", () => {
        const roomName = socket.data.room;
        if (roomName) {
          handleLeave(socket, roomName);
          handleGameLeave(socket, roomName, io);
        }
      });
    });
  }

  res.end();
}

export const config = {
  api: {
    bodyParser: false,
  },
};
