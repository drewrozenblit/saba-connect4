const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const ROWS = 6;
const COLS = 7;

// In-memory room store: code -> { p1, p2, p1Name, p2Name, board, currentTurn, roundStarter, scores, gameOver, winningCells }
const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function checkWin(board, row, col, player) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const line = [[row, col]];
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        line.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

function sendJSON(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastState(room) {
  const state = {
    type: 'STATE',
    roomCode: room.code,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    board: room.board,
    currentTurn: room.currentTurn,
    roundStarter: room.roundStarter,
    scores: room.scores,
    gameOver: room.gameOver,
    winningCells: room.winningCells,
    p2Connected: Boolean(room.p2 && room.p2.readyState === 1)
  };
  sendJSON(room.p1, state);
  sendJSON(room.p2, state);
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  const filePath = path.join(__dirname, 'public', urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath);
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json'
    };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.playerNum = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'CREATE') {
      const code = generateCode();
      const room = {
        code,
        p1: ws,
        p2: null,
        p1Name: (msg.name || '').trim().slice(0, 16) || 'סבא',
        p2Name: 'Grandchild',
        board: emptyBoard(),
        currentTurn: 1,
        roundStarter: 1,
        scores: { 1: 0, 2: 0 },
        gameOver: false,
        winningCells: []
      };
      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerNum = 1;
      sendJSON(ws, { type: 'CREATED', roomCode: code, p1Name: room.p1Name });
      return;
    }

    if (msg.type === 'JOIN') {
      const code = (msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendJSON(ws, { type: 'ERROR', message: `Room ${code} not found. Check the 4 letters.` });
        return;
      }
      if (room.p2 && room.p2.readyState === 1) {
        sendJSON(ws, { type: 'ERROR', message: `Room ${code} already has 2 players.` });
        return;
      }
      room.p2 = ws;
      room.p2Name = (msg.name || '').trim().slice(0, 16) || 'Grandchild';
      ws.roomCode = code;
      ws.playerNum = 2;
      sendJSON(ws, { type: 'JOINED', roomCode: code, playerNum: 2 });
      broadcastState(room);
      return;
    }

    const room = rooms.get(ws.roomCode);
    if (!room) return;

    if (msg.type === 'MOVE') {
      if (room.gameOver || ws.playerNum !== room.currentTurn) return;
      const col = Number(msg.col);
      if (!Number.isInteger(col) || col < 0 || col >= COLS) return;

      let row = -1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (room.board[r][col] === 0) {
          row = r;
          break;
        }
      }
      if (row === -1) return;

      room.board[row][col] = ws.playerNum;
      const winLine = checkWin(room.board, row, col, ws.playerNum);
      if (winLine) {
        room.gameOver = true;
        room.winningCells = winLine;
        room.scores[ws.playerNum]++;
      } else if (room.board[0].every((c) => c !== 0)) {
        room.gameOver = true;
      } else {
        room.currentTurn = ws.playerNum === 1 ? 2 : 1;
      }
      broadcastState(room);
      return;
    }

    if (msg.type === 'RESET') {
      room.roundStarter = room.roundStarter === 1 ? 2 : 1;
      room.currentTurn = room.roundStarter;
      room.board = emptyBoard();
      room.gameOver = false;
      room.winningCells = [];
      broadcastState(room);
      return;
    }

    if (msg.type === 'EMOJI') {
      const target = ws.playerNum === 1 ? room.p2 : room.p1;
      sendJSON(target, { type: 'EMOJI', emoji: String(msg.emoji || '❤️').slice(0, 8) });
    }
  });

  ws.on('close', () => {
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    if (ws.playerNum === 1) {
      sendJSON(room.p2, { type: 'PEER_LEFT', message: 'סבא left the room.' });
      rooms.delete(ws.roomCode);
    } else if (ws.playerNum === 2) {
      room.p2 = null;
      sendJSON(room.p1, { type: 'PEER_LEFT', message: `${room.p2Name} disconnected.` });
    }
  });
});

// Keep WebSocket connections alive through proxies/CDNs
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
});

server.listen(PORT, () => {
  console.log(`סבא & אני Connect 4 server running on http://localhost:${PORT}`);
});
