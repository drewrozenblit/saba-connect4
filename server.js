const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
    return;
  }
  const filePath = path.join(__dirname, 'index.html');
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading index.html');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
  });
});

const wss = new WebSocketServer({ server });

// Room store: roomCode -> { board, turn, scores, clients: Set<ws> }
const rooms = new Map();

function createInitialBoard() {
  // 8x8 board: null, or { color: 'red' | 'yellow', king: boolean }
  // Yellow at top (rows 0..2), Red at bottom (rows 5..7) on dark squares ((r + c) % 2 === 1)
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        board[r][c] = { color: 'yellow', king: false };
      }
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        board[r][c] = { color: 'red', king: false };
      }
    }
  }
  return board;
}

function getOrCreateRoom(code) {
  const roomCode = (code || 'SABA').toUpperCase().trim().slice(0, 12) || 'SABA';
  if (!rooms.has(roomCode)) {
    rooms.set(roomCode, {
      code: roomCode,
      board: createInitialBoard(),
      turn: 'red',
      scores: { red: 0, yellow: 0 },
      lastMove: null,
      clients: new Set()
    });
  }
  return rooms.get(roomCode);
}

function broadcastState(room, extra = {}) {
  const payload = JSON.stringify({
    type: 'state',
    code: room.code,
    board: room.board,
    turn: room.turn,
    scores: room.scores,
    lastMove: room.lastMove,
    playersOnline: room.clients.size,
    ...extra
  });
  for (const client of room.clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

wss.on('connection', (ws) => {
  let currentRoom = null;

  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'join') {
      if (currentRoom) {
        currentRoom.clients.delete(ws);
        broadcastState(currentRoom);
      }
      currentRoom = getOrCreateRoom(msg.room);
      currentRoom.clients.add(ws);
      broadcastState(currentRoom);
      return;
    }

    if (!currentRoom) return;

    if (msg.type === 'move') {
      const { from, to } = msg;
      if (!from || !to) return;
      const { r: fr, c: fc } = from;
      const { r: tr, c: tc } = to;
      if (
        fr < 0 || fr > 7 || fc < 0 || fc > 7 ||
        tr < 0 || tr > 7 || tc < 0 || tc > 7
      ) return;

      const piece = currentRoom.board[fr][fc];
      if (!piece) return;
      // Only allow moving on dark squares and into empty squares
      if ((tr + tc) % 2 !== 1) return;
      if (currentRoom.board[tr][tc] !== null) return;

      const dr = tr - fr;
      const dc = tc - fc;
      if (Math.abs(dr) !== Math.abs(dc) || dr === 0) return;

      // Free-play diagonal move or jump capture (supports 1-step diagonal or 2-step capture)
      if (Math.abs(dr) === 2) {
        const mr = (fr + tr) / 2;
        const mc = (fc + tc) / 2;
        const midPiece = currentRoom.board[mr][mc];
        if (midPiece && midPiece.color !== piece.color) {
          currentRoom.board[mr][mc] = null;
        }
      }

      currentRoom.board[tr][tc] = piece;
      currentRoom.board[fr][fc] = null;

      // Crown king when reaching far end
      if (piece.color === 'red' && tr === 0) piece.king = true;
      if (piece.color === 'yellow' && tr === 7) piece.king = true;

      currentRoom.lastMove = { from, to };
      currentRoom.turn = piece.color === 'red' ? 'yellow' : 'red';

      // Check if one side has zero pieces left
      let redCount = 0;
      let yellowCount = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = currentRoom.board[r][c];
          if (p?.color === 'red') redCount++;
          if (p?.color === 'yellow') yellowCount++;
        }
      }
      if (yellowCount === 0) currentRoom.scores.red += 1;
      if (redCount === 0) currentRoom.scores.yellow += 1;

      broadcastState(currentRoom);
    } else if (msg.type === 'reset') {
      currentRoom.board = createInitialBoard();
      currentRoom.turn = 'red';
      currentRoom.lastMove = null;
      broadcastState(currentRoom);
    } else if (msg.type === 'emoji') {
      broadcastState(currentRoom, { emoji: msg.emoji });
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      currentRoom.clients.delete(ws);
      broadcastState(currentRoom);
    }
  });
});

// Keep-alive ping so Render / mobile browsers never silently stall
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

wss.on('close', () => clearInterval(interval));

server.listen(PORT, () => {
  console.log(`Checkers server running on port ${PORT}`);
});
