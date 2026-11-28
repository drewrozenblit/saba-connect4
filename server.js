const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

const C4_ROWS = 6;
const C4_COLS = 7;

const MEMORY_PAIRS = [
  { id: 'lion', icon: '🦁', label: 'Lion' },
  { id: 'rocket', icon: '🚀', label: 'Rocket' },
  { id: 'dino', icon: '🦖', label: 'Dino' },
  { id: 'pizza', icon: '🍕', label: 'Pizza' },
  { id: 'star', icon: '🌟', label: 'Star' },
  { id: 'whale', icon: '🐳', label: 'Whale' },
  { id: 'train', icon: '🚂', label: 'Train' },
  { id: 'icecream', icon: '🍦', label: 'Ice Cream' }
];

const RPS_CHOICES = ['rock', 'paper', 'scissors'];

const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

function emptyC4Board() {
  return Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(0));
}

function checkC4Win(board, row, col, player) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const line = [[row, col]];
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[r][c] === player) {
        line.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

function checkTTTWin(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a] !== 0 && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function createShuffledMemoryDeck() {
  const deck = [];
  MEMORY_PAIRS.forEach((item) => {
    deck.push({ pairId: item.id, icon: item.icon, label: item.label, flipped: false, matchedBy: 0 });
    deck.push({ pairId: item.id, icon: item.icon, label: item.label, flipped: false, matchedBy: 0 });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function createFreshGameState(gameType, starter = 1) {
  if (gameType === 'tictactoe') {
    return {
      board: Array(9).fill(0),
      currentTurn: starter,
      roundStarter: starter,
      gameOver: false,
      winningLine: [],
      winner: 0
    };
  }
  if (gameType === 'memory') {
    return {
      cards: createShuffledMemoryDeck(),
      flippedIndices: [],
      lockBoard: false,
      currentTurn: starter,
      roundStarter: starter,
      matchedCounts: { 1: 0, 2: 0 },
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'rps') {
    return {
      picks: { 1: null, 2: null },
      roundNum: 1,
      roundPoints: { 1: 0, 2: 0 },
      lastResult: null,
      gameOver: false,
      winner: 0
    };
  }
  // Default: connect4
  return {
    board: emptyC4Board(),
    currentTurn: starter,
    roundStarter: starter,
    gameOver: false,
    winningCells: [],
    winner: 0
  };
}

function sanitizeGameType(raw) {
  const allowed = ['connect4', 'tictactoe', 'memory', 'rps'];
  return allowed.includes(raw) ? raw : 'connect4';
}

function sendJSON(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function clearMemoryTimer(room) {
  if (room && room.memoryTimer) {
    clearTimeout(room.memoryTimer);
    room.memoryTimer = null;
  }
}

function broadcastState(room) {
  const basePayload = {
    type: 'STATE',
    roomCode: room.code,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    p2Connected: Boolean(room.p2 && room.p2.readyState === 1),
    gameType: room.gameType,
    scores: room.scores
  };

  if (room.gameType === 'rps' && !room.state.gameOver) {
    // Hide unrevealed opponent pick until both have picked
    const bothPicked = Boolean(room.state.picks[1] && room.state.picks[2]);
    const stateForP1 = {
      ...room.state,
      picks: {
        1: room.state.picks[1],
        2: bothPicked ? room.state.picks[2] : (room.state.picks[2] ? 'READY' : null)
      }
    };
    const stateForP2 = {
      ...room.state,
      picks: {
        1: bothPicked ? room.state.picks[1] : (room.state.picks[1] ? 'READY' : null),
        2: room.state.picks[2]
      }
    };
    sendJSON(room.p1, { ...basePayload, state: stateForP1 });
    sendJSON(room.p2, { ...basePayload, state: stateForP2 });
    return;
  }

  sendJSON(room.p1, { ...basePayload, state: room.state });
  sendJSON(room.p2, { ...basePayload, state: room.state });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  const publicRoot = path.join(__dirname, 'public');
  const filePath = path.join(publicRoot, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(publicRoot)) {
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
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'CREATE') {
      const code = generateCode();
      const gameType = sanitizeGameType(msg.gameType);
      const room = {
        code,
        p1: ws,
        p2: null,
        p1Name: (msg.name || '').trim().slice(0, 16) || 'סבא',
        p2Name: 'Grandchild',
        gameType,
        scores: {
          connect4: { 1: 0, 2: 0 },
          tictactoe: { 1: 0, 2: 0 },
          memory: { 1: 0, 2: 0 },
          rps: { 1: 0, 2: 0 }
        },
        state: createFreshGameState(gameType, 1),
        memoryTimer: null
      };
      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerNum = 1;
      sendJSON(ws, { type: 'CREATED', roomCode: code, p1Name: room.p1Name, gameType });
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

    if (msg.type === 'SWITCH_GAME') {
      clearMemoryTimer(room);
      const nextGame = sanitizeGameType(msg.gameType);
      room.gameType = nextGame;
      room.state = createFreshGameState(nextGame, 1);
      broadcastState(room);
      return;
    }

    if (msg.type === 'RESET') {
      clearMemoryTimer(room);
      const prevStarter = room.state.roundStarter || 1;
      const nextStarter = prevStarter === 1 ? 2 : 1;
      room.state = createFreshGameState(room.gameType, nextStarter);
      broadcastState(room);
      return;
    }

    if (msg.type === 'EMOJI') {
      const target = ws.playerNum === 1 ? room.p2 : room.p1;
      sendJSON(target, { type: 'EMOJI', emoji: String(msg.emoji || '❤️').slice(0, 8) });
      return;
    }

    // GAME MOVES
    if (msg.type === 'MOVE') {
      const p = ws.playerNum;
      const st = room.state;

      if (room.gameType === 'connect4') {
        if (st.gameOver || p !== st.currentTurn) return;
        const col = Number(msg.col);
        if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return;

        let row = -1;
        for (let r = C4_ROWS - 1; r >= 0; r--) {
          if (st.board[r][col] === 0) {
            row = r;
            break;
          }
        }
        if (row === -1) return;

        st.board[row][col] = p;
        const winLine = checkC4Win(st.board, row, col, p);
        if (winLine) {
          st.gameOver = true;
          st.winningCells = winLine;
          st.winner = p;
          room.scores.connect4[p]++;
        } else if (st.board[0].every((c) => c !== 0)) {
          st.gameOver = true;
          st.winner = 0;
        } else {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'tictactoe') {
        if (st.gameOver || p !== st.currentTurn) return;
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= 9) return;
        if (st.board[idx] !== 0) return;

        st.board[idx] = p;
        const winRes = checkTTTWin(st.board);
        if (winRes) {
          st.gameOver = true;
          st.winningLine = winRes.line;
          st.winner = winRes.winner;
          room.scores.tictactoe[p]++;
        } else if (st.board.every((cell) => cell !== 0)) {
          st.gameOver = true;
          st.winner = 0;
        } else {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'memory') {
        if (st.gameOver || st.lockBoard || p !== st.currentTurn) return;
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= st.cards.length) return;
        const card = st.cards[idx];
        if (card.flipped || card.matchedBy !== 0) return;

        card.flipped = true;
        st.flippedIndices.push(idx);

        if (st.flippedIndices.length === 2) {
          const [i1, i2] = st.flippedIndices;
          const c1 = st.cards[i1];
          const c2 = st.cards[i2];

          if (c1.pairId === c2.pairId) {
            c1.matchedBy = p;
            c2.matchedBy = p;
            st.matchedCounts[p]++;
            st.flippedIndices = [];

            const totalMatched = st.matchedCounts[1] + st.matchedCounts[2];
            if (totalMatched === MEMORY_PAIRS.length) {
              st.gameOver = true;
              if (st.matchedCounts[1] > st.matchedCounts[2]) {
                st.winner = 1;
                room.scores.memory[1]++;
              } else if (st.matchedCounts[2] > st.matchedCounts[1]) {
                st.winner = 2;
                room.scores.memory[2]++;
              } else {
                st.winner = 0;
              }
            }
            broadcastState(room);
          } else {
            st.lockBoard = true;
            broadcastState(room);
            clearMemoryTimer(room);
            room.memoryTimer = setTimeout(() => {
              if (!rooms.has(room.code) || room.gameType !== 'memory') return;
              c1.flipped = false;
              c2.flipped = false;
              st.flippedIndices = [];
              st.lockBoard = false;
              st.currentTurn = p === 1 ? 2 : 1;
              broadcastState(room);
            }, 1100);
          }
        } else {
          broadcastState(room);
        }
        return;
      }

      if (room.gameType === 'rps') {
        if (st.gameOver) return;
        const choice = String(msg.choice || '');
        if (!RPS_CHOICES.includes(choice)) return;
        if (st.picks[p]) return; // Already picked this throw

        st.picks[p] = choice;

        if (st.picks[1] && st.picks[2]) {
          const c1 = st.picks[1];
          const c2 = st.picks[2];
          let throwWinner = 0;
          if (c1 !== c2) {
            if (
              (c1 === 'rock' && c2 === 'scissors') ||
              (c1 === 'scissors' && c2 === 'paper') ||
              (c1 === 'paper' && c2 === 'rock')
            ) {
              throwWinner = 1;
            } else {
              throwWinner = 2;
            }
          }

          if (throwWinner === 1) st.roundPoints[1]++;
          if (throwWinner === 2) st.roundPoints[2]++;

          st.lastResult = {
            p1Choice: c1,
            p2Choice: c2,
            throwWinner
          };

          if (st.roundPoints[1] >= 3 || st.roundPoints[2] >= 3) {
            st.gameOver = true;
            st.winner = st.roundPoints[1] >= 3 ? 1 : 2;
            room.scores.rps[st.winner]++;
            broadcastState(room);
          } else {
            broadcastState(room);
            // Reset picks for next throw after showing result
            setTimeout(() => {
              if (!rooms.has(room.code) || room.gameType !== 'rps' || st.gameOver) return;
              st.picks = { 1: null, 2: null };
              st.roundNum++;
              broadcastState(room);
            }, 1800);
          }
        } else {
          broadcastState(room);
        }
      }
    }
  });

  ws.on('close', () => {
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    if (ws.playerNum === 1) {
      clearMemoryTimer(room);
      sendJSON(room.p2, { type: 'PEER_LEFT', message: `${room.p1Name} left the game room.` });
      rooms.delete(ws.roomCode);
    } else if (ws.playerNum === 2) {
      clearMemoryTimer(room);
      room.p2 = null;
      sendJSON(room.p1, { type: 'PEER_LEFT', message: `${room.p2Name} disconnected.` });
    }
  });
});

setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

server.listen(PORT, () => {
  console.log(`סבא & אני Game Arcade running on http://localhost:${PORT}`);
});
