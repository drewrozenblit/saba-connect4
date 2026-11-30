const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const C4_ROWS = 6;
const C4_COLS = 7;
const DAB_DOTS = 5;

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

const HANGMAN_WORDS_EN = [
  { word: 'ELEPHANT', emoji: '🐘', hint: 'A huge gray animal with a trunk' },
  { word: 'DINOSAUR', emoji: '🦖', hint: 'A giant reptile from long ago' },
  { word: 'RAINBOW', emoji: '🌈', hint: 'Colorful arc in the sky after rain' },
  { word: 'DOLPHIN', emoji: '🐬', hint: 'A smart ocean animal that jumps in waves' },
  { word: 'GIRAFFE', emoji: '🦒', hint: 'Tall animal with a super long neck' }
];

const HANGMAN_WORDS_HE = [
  { word: 'פיל', emoji: '🐘', hint: 'חיה אפורה ענקית עם חדק ארוך' },
  { word: 'דינוזאור', emoji: '🦖', hint: 'זוחל ענק שחי פעם מזמן' },
  { word: 'אבטיח', emoji: '🍉', hint: 'פרי קיץ גדול, ירוק מבחוץ ואדום מבפנים' },
  { word: 'קשת', emoji: '🌈', hint: 'מופיעה בשמיים בצבעים אחרי הגשם' },
  { word: 'פרפר', emoji: '🦋', hint: 'חרק צבעוני שפעם היה זחל' },
  { word: 'שוקולד', emoji: '🍫', hint: 'ממתק חום ומתוק' },
  { word: 'פינגווין', emoji: '🐧', hint: 'ציפור בשחור-לבן שאוהבת קרח' },
  { word: 'דולפין', emoji: '🐬', hint: 'חיה חכמה בים שקופצת בגלים' },
  { word: 'חללית', emoji: '🚀', hint: 'טסה לחלל ולירח' },
  { word: 'גלידה', emoji: '🍦', hint: 'קינוח קר ומתוק בגביע' },
  { word: 'רכבת', emoji: '🚂', hint: 'נוסעת על פסים עם קרונות' },
  { word: 'אריה', emoji: '🦁', hint: 'מלך החיות עם רעמה' },
  { word: 'תפוח', emoji: '🍎', hint: 'פרי אדום או ירוק ומתוק' },
  { word: 'כלב', emoji: '🐶', hint: 'חברו הטוב ביותר של האדם' },
  { word: 'חתול', emoji: '🐱', hint: 'חיה שאומרת מיאו' },
  { word: 'שמש', emoji: '☀️', hint: 'מאירה ומחממת אותנו ביום' },
  { word: 'ירח', emoji: '🌙', hint: 'מאיר בשמיים בלילה' },
  { word: 'אופניים', emoji: '🚲', hint: 'רוכבים עליהם עם שני גלגלים' },
  { word: 'עץ', emoji: '🌳', hint: 'גזע ועלים ירוקים' },
  { word: 'דג', emoji: '🐟', hint: 'שוחה במים עם סנפירים' }
];

const WORDRACE_WORDS_HE = HANGMAN_WORDS_HE.slice();
const ALLOWED_GAMES = [
  'connect4', 'tictactoe', 'memory', 'dots', 'hangman',
  'checkers', 'draw', 'spotdiff', 'wordrace', 'math'
];

const rooms = new Map();

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArr(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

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
  return shuffleArr(deck);
}

function buildSingleMathCandidate(opMode, level) {
  const activeOp = opMode === 'all' ? ['+-', '*', '/', '%'][randInt(0, 3)] : opMode;
  let a = 0, b = 0, op = '+', answer = 0;

  if (activeOp === '+-') {
    if (Math.random() < 0.52) {
      op = '+';
      if (level === 'easy') { a = randInt(2, 18); b = randInt(1, 18); }
      else if (level === 'medium') { a = randInt(12, 65); b = randInt(8, 55); }
      else { a = randInt(45, 190); b = randInt(25, 145); }
      answer = a + b;
    } else {
      op = '-';
      if (level === 'easy') { a = randInt(5, 25); b = randInt(1, a); }
      else if (level === 'medium') { a = randInt(25, 95); b = randInt(4, Math.min(45, a)); }
      else { a = randInt(75, 250); b = randInt(15, Math.min(120, a)); }
      answer = a - b;
    }
  } else if (activeOp === '*') {
    op = '×';
    if (level === 'easy') { a = randInt(2, 9); b = randInt(2, 8); }
    else if (level === 'medium') { a = randInt(3, 15); b = randInt(3, 20); }
    else { a = randInt(6, 25); b = randInt(5, 20); }
    answer = a * b;
  } else if (activeOp === '/') {
    op = '÷';
    if (level === 'easy') { b = randInt(2, 6); answer = randInt(1, 10); a = b * answer; }
    else if (level === 'medium') { b = randInt(3, 12); answer = randInt(2, 15); a = b * answer; }
    else { b = randInt(5, 16); answer = randInt(4, 24); a = b * answer; }
  } else {
    op = '%';
    if (level === 'easy') { b = randInt(2, 6); a = randInt(b + 1, 24); }
    else if (level === 'medium') { b = randInt(3, 10); a = randInt(b + 2, 55); }
    else { b = randInt(5, 15); a = randInt(b + 4, 120); }
    answer = a % b;
  }

  const question = `${a} ${op} ${b} = ?`;
  const choicesSet = new Set([answer]);
  while (choicesSet.size < 4) {
    const spread = Math.max(3, Math.min(15, Math.floor(Math.abs(answer) * 0.35) + 2));
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    choicesSet.add(Math.max(0, answer + delta));
  }

  return { question, answer, options: shuffleArr(Array.from(choicesSet)) };
}

function generateMathProblem(room, opMode, level) {
  let candidate = null;
  const blocked = new Set((room.recentMathQuestions || []).slice(-14));
  for (let attempt = 0; attempt < 30; attempt++) {
    candidate = buildSingleMathCandidate(opMode, level);
    if (!blocked.has(candidate.question)) break;
  }
  room.recentMathQuestions = [...(room.recentMathQuestions || []), candidate.question].slice(-40);
  return candidate;
}

function createFreshGameState(gameType, starter = 1, room = null) {
  if (gameType === 'tictactoe') {
    return { board: Array(9).fill(0), currentTurn: starter, roundStarter: starter, gameOver: false, winningLine: [], winner: 0 };
  }
  if (gameType === 'memory') {
    return { cards: createShuffledMemoryDeck(), flippedIndices: [], lockBoard: false, currentTurn: starter, roundStarter: starter, matchedCounts: { 1: 0, 2: 0 }, gameOver: false, winner: 0 };
  }
  if (gameType === 'dots') {
    const boxesCount = DAB_DOTS - 1;
    return {
      dots: DAB_DOTS,
      hEdges: Array.from({ length: DAB_DOTS }, () => Array(boxesCount).fill(0)),
      vEdges: Array.from({ length: boxesCount }, () => Array(DAB_DOTS).fill(0)),
      boxes: Array.from({ length: boxesCount }, () => Array(boxesCount).fill(0)),
      boxCounts: { 1: 0, 2: 0 },
      currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0
    };
  }
  if (gameType === 'hangman') {
    const item = HANGMAN_WORDS_HE[randInt(0, HANGMAN_WORDS_HE.length - 1)];
    return {
      secretWord: item.word, emoji: item.emoji, hint: item.hint,
      guessed: [], wrongCount: 0, maxWrong: 6,
      guesser: starter, setter: starter === 1 ? 2 : 1,
      roundStarter: starter, gameOver: false, winner: 0
    };
  }
  if (gameType === 'checkers') {
    const b = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) b[r][c] = { p: 2, king: false };
      }
    }
    for (let r = 5; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) b[r][c] = { p: 1, king: false };
      }
    }
    return { board: b, currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0 };
  }
  if (gameType === 'draw') {
    return { prompt: 'בית עם שמש 🏠☀️', currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0 };
  }
  if (gameType === 'spotdiff') {
    const base = ['☀️', '🌲', '🏠', '🌸', '🐱', '🎈'];
    const diffIdx = [1, 3, 5];
    const changed = { 1: '🌻', 3: '🦋', 5: '⭐' };
    return { base, diffIdx, changed, found: [], currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0 };
  }
  if (gameType === 'wordrace') {
    const item = WORDRACE_WORDS_HE[randInt(0, WORDRACE_WORDS_HE.length - 1)];
    return {
      secretWord: item.word, emoji: item.emoji, hint: item.hint,
      guessed: [], currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0
    };
  }
  if (gameType === 'math') {
    const opMode = (room && room.mathOpMode) || '+-';
    const level = (room && room.mathLevel) || 'easy';
    const prob = room ? generateMathProblem(room, opMode, level) : buildSingleMathCandidate(opMode, level);
    return {
      opMode, level, question: prob.question, answer: prob.answer, options: prob.options,
      streak: { 1: 0, 2: 0 }, targetWins: 5, feedback: 'Pick the right answer!',
      currentTurn: starter, roundStarter: starter, gameOver: false, winner: 0
    };
  }
  return { board: emptyC4Board(), currentTurn: starter, roundStarter: starter, gameOver: false, winningCells: [], winner: 0 };
}

function sanitizeGameType(raw) {
  return ALLOWED_GAMES.includes(raw) ? raw : 'connect4';
}

function sendJSON(ws, payload) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
}

function clearMemoryTimer(room) {
  if (room && room.memoryTimer) {
    clearTimeout(room.memoryTimer);
    room.memoryTimer = null;
  }
}

function sanitizeStateForPlayer(room) {
  const st = room.state;
  if (room.gameType === 'hangman' || room.gameType === 'wordrace') {
    const maskedChars = st.secretWord.split('').map((ch) => (st.gameOver || st.guessed.includes(ch)) ? ch : '_');
    return {
      maskedChars, emoji: st.emoji, hint: st.hint, guessed: st.guessed,
      wrongCount: st.wrongCount || 0, maxWrong: st.maxWrong || 6,
      guesser: st.guesser, setter: st.setter, currentTurn: st.currentTurn,
      roundStarter: st.roundStarter, gameOver: st.gameOver, winner: st.winner
    };
  }
  if (room.gameType === 'math') {
    const { answer, ...publicMath } = st;
    return publicMath;
  }
  return st;
}

function broadcastState(room) {
  const basePayload = {
    type: 'STATE',
    roomCode: room.code,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    p2Connected: Boolean(room.p2 && room.p2.readyState === 1),
    gameType: room.gameType,
    scores: room.scores,
    state: sanitizeStateForPlayer(room)
  };
  sendJSON(room.p1, basePayload);
  sendJSON(room.p2, basePayload);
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
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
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
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === 'CREATE') {
      const code = generateCode();
      const gameType = sanitizeGameType(msg.gameType);
      const room = {
        code,
        p1: ws,
        p2: null,
        p1Name: (msg.name || '').trim().slice(0, 16) || 'סבא',
        p2Name: 'Child',
        gameType,
        mathOpMode: '+-',
        mathLevel: 'easy',
        recentMathQuestions: [],
        scores: {
          connect4: { 1: 0, 2: 0 }, tictactoe: { 1: 0, 2: 0 }, memory: { 1: 0, 2: 0 },
          dots: { 1: 0, 2: 0 }, hangman: { 1: 0, 2: 0 }, checkers: { 1: 0, 2: 0 },
          draw: { 1: 0, 2: 0 }, spotdiff: { 1: 0, 2: 0 }, wordrace: { 1: 0, 2: 0 },
          math: { 1: 0, 2: 0 }
        },
        state: null,
        memoryTimer: null
      };
      room.state = createFreshGameState(gameType, 1, room);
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
      room.p2Name = (msg.name || '').trim().slice(0, 16) || 'Child';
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
      room.state = createFreshGameState(nextGame, 1, room);
      broadcastState(room);
      return;
    }

    if (msg.type === 'RESET') {
      clearMemoryTimer(room);
      const nextStarter = (room.state && room.state.roundStarter === 1) ? 2 : 1;
      room.state = createFreshGameState(room.gameType, nextStarter, room);
      broadcastState(room);
      return;
    }

    if (msg.type === 'EMOJI') {
      const target = ws.playerNum === 1 ? room.p2 : room.p1;
      sendJSON(target, { type: 'EMOJI', emoji: String(msg.emoji || '❤️').slice(0, 8) });
      return;
    }

    if (msg.type === 'MOVE') {
      const p = ws.playerNum;
      const st = room.state;
      if (!st) return;

      if (room.gameType === 'math') {
        if (msg.action === 'SET_OP' && ['+-', '*', '/', '%', 'all'].includes(msg.opMode)) {
          room.mathOpMode = msg.opMode;
          room.state = createFreshGameState('math', st.currentTurn || 1, room);
          broadcastState(room);
          return;
        }
        if (msg.action === 'SET_LEVEL' && ['easy', 'medium', 'hard'].includes(msg.level)) {
          room.mathLevel = msg.level;
          room.state = createFreshGameState('math', st.currentTurn || 1, room);
          broadcastState(room);
          return;
        }
        if (msg.action === 'ANSWER' && !st.gameOver && p === st.currentTurn) {
          const chosen = Number(msg.value);
          const pName = p === 1 ? room.p1Name : room.p2Name;
          if (chosen === Number(st.answer)) {
            st.streak[p]++;
            st.feedback = `✅ ${pName} got it right! (${st.question.replace('= ?', `= ${st.answer}`)})`;
            if (st.streak[p] >= st.targetWins) {
              st.gameOver = true; st.winner = p; room.scores.math[p]++;
              broadcastState(room); return;
            }
          } else {
            st.feedback = `❌ Not ${chosen} — ${st.question.replace('= ?', `= ${st.answer}`)}`;
          }
          const nextProb = generateMathProblem(room, room.mathOpMode, room.mathLevel);
          st.question = nextProb.question; st.answer = nextProb.answer; st.options = nextProb.options;
          st.currentTurn = p === 1 ? 2 : 1;
          broadcastState(room);
        }
        return;
      }

      if (room.gameType === 'connect4' && !st.gameOver && p === st.currentTurn) {
        const col = Number(msg.col);
        if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return;
        let row = -1;
        for (let r = C4_ROWS - 1; r >= 0; r--) {
          if (st.board[r][col] === 0) { row = r; break; }
        }
        if (row === -1) return;
        st.board[row][col] = p;
        const winLine = checkC4Win(st.board, row, col, p);
        if (winLine) { st.gameOver = true; st.winningCells = winLine; st.winner = p; room.scores.connect4[p]++; }
        else if (st.board[0].every((c) => c !== 0)) { st.gameOver = true; st.winner = 0; }
        else { st.currentTurn = p === 1 ? 2 : 1; }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'tictactoe' && !st.gameOver && p === st.currentTurn) {
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= 9 || st.board[idx] !== 0) return;
        st.board[idx] = p;
        const winRes = checkTTTWin(st.board);
        if (winRes) { st.gameOver = true; st.winningLine = winRes.line; st.winner = winRes.winner; room.scores.tictactoe[p]++; }
        else if (st.board.every((cell) => cell !== 0)) { st.gameOver = true; st.winner = 0; }
        else { st.currentTurn = p === 1 ? 2 : 1; }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'memory' && !st.gameOver && !st.lockBoard && p === st.currentTurn) {
        const idx = Number(msg.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= st.cards.length) return;
        const card = st.cards[idx];
        if (card.flipped || card.matchedBy !== 0) return;
        card.flipped = true;
        st.flippedIndices.push(idx);
        if (st.flippedIndices.length === 2) {
          const [i1, i2] = st.flippedIndices;
          const c1 = st.cards[i1], c2 = st.cards[i2];
          if (c1.pairId === c2.pairId) {
            c1.matchedBy = p; c2.matchedBy = p;
            st.matchedCounts[p]++;
            st.flippedIndices = [];
            if (st.matchedCounts[1] + st.matchedCounts[2] === MEMORY_PAIRS.length) {
              st.gameOver = true;
              if (st.matchedCounts[1] > st.matchedCounts[2]) { st.winner = 1; room.scores.memory[1]++; }
              else if (st.matchedCounts[2] > st.matchedCounts[1]) { st.winner = 2; room.scores.memory[2]++; }
              else st.winner = 0;
            }
            broadcastState(room);
          } else {
            st.lockBoard = true;
            broadcastState(room);
            clearMemoryTimer(room);
            room.memoryTimer = setTimeout(() => {
              if (!rooms.has(room.code) || room.gameType !== 'memory') return;
              c1.flipped = false; c2.flipped = false;
              st.flippedIndices = []; st.lockBoard = false;
              st.currentTurn = p === 1 ? 2 : 1;
              broadcastState(room);
            }, 1100);
          }
        } else {
          broadcastState(room);
        }
        return;
      }

      if (room.gameType === 'dots' && !st.gameOver && p === st.currentTurn) {
        const boxesCount = st.dots - 1;
        const r = Number(msg.r), c = Number(msg.c);
        if (msg.orientation === 'h' && st.hEdges[r] && st.hEdges[r][c] === 0) st.hEdges[r][c] = p;
        else if (msg.orientation === 'v' && st.vEdges[r] && st.vEdges[r][c] === 0) st.vEdges[r][c] = p;
        else return;

        let completedAny = false;
        for (let br = 0; br < boxesCount; br++) {
          for (let bc = 0; bc < boxesCount; bc++) {
            if (st.boxes[br][bc] === 0 && st.hEdges[br][bc] && st.hEdges[br + 1][bc] && st.vEdges[br][bc] && st.vEdges[br][bc + 1]) {
              st.boxes[br][bc] = p; st.boxCounts[p]++; completedAny = true;
            }
          }
        }
        if (st.boxCounts[1] + st.boxCounts[2] === boxesCount * boxesCount) {
          st.gameOver = true;
          if (st.boxCounts[1] > st.boxCounts[2]) { st.winner = 1; room.scores.dots[1]++; }
          else if (st.boxCounts[2] > st.boxCounts[1]) { st.winner = 2; room.scores.dots[2]++; }
          else st.winner = 0;
        } else if (!completedAny) {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'checkers' && !st.gameOver && p === st.currentTurn) {
        const fromR = Number(msg.fromR), fromC = Number(msg.fromC), toR = Number(msg.toR), toC = Number(msg.toC);
        const piece = st.board[fromR] && st.board[fromR][fromC];
        if (!piece || piece.p !== p || !st.board[toR] || st.board[toR][toC] !== null) return;
        const dr = toR - fromR, dc = Math.abs(toC - fromC);
        if (Math.abs(dr) === 1 && dc === 1) {
          st.board[toR][toC] = piece; st.board[fromR][fromC] = null;
          if ((p === 1 && toR === 0) || (p === 2 && toR === 7)) piece.king = true;
          st.currentTurn = p === 1 ? 2 : 1;
          broadcastState(room);
        } else if (Math.abs(dr) === 2 && dc === 2) {
          const midR = (fromR + toR) / 2, midC = (fromC + toC) / 2;
          const midPiece = st.board[midR][midC];
          if (midPiece && midPiece.p !== p) {
            st.board[toR][toC] = piece; st.board[fromR][fromC] = null; st.board[midR][midC] = null;
            if ((p === 1 && toR === 0) || (p === 2 && toR === 7)) piece.king = true;
            st.currentTurn = p === 1 ? 2 : 1;
            broadcastState(room);
          }
        }
        return;
      }

      if ((room.gameType === 'hangman' || room.gameType === 'wordrace') && !st.gameOver && p === st.guesser) {
        const letter = String(msg.letter || '').trim();
        if (!letter || st.guessed.includes(letter)) return;
        st.guessed.push(letter);
        if (st.secretWord.includes(letter)) {
          if (room.gameType === 'wordrace') room.scores.wordrace[p]++;
        } else if (room.gameType === 'hangman') {
          st.wrongCount++;
        }
        const allRevealed = st.secretWord.split('').every((ch) => st.guessed.includes(ch));
        if (allRevealed) { st.gameOver = true; st.winner = st.guesser; room.scores[room.gameType][st.guesser]++; }
        else if (room.gameType === 'hangman' && st.wrongCount >= st.maxWrong) { st.gameOver = true; st.winner = st.setter; room.scores.hangman[st.setter]++; }
        else if (room.gameType === 'wordrace') { st.currentTurn = p === 1 ? 2 : 1; }
        broadcastState(room);
        return;
      }

      if (room.gameType === 'draw') {
        if (msg.action === 'AWARD' && !st.gameOver) {
          const pName = p === 1 ? room.p1Name : room.p2Name;
          room.scores.draw[p] = (room.scores.draw[p] || 0) + 1;
          st.currentTurn = p === 1 ? 2 : 1;
          st.lastAction = `${pName} scored a point!`;
          broadcastState(room);
          return;
        }
        if (msg.action === 'CLEAR') {
          st.clearSeq = (st.clearSeq || 0) + 1;
          broadcastState(room);
          return;
        }
      }

      if (room.gameType === 'spotdiff' && !st.gameOver) {
        const idx = Number(msg.idx);
        if (st.diffIdx.includes(idx) && !st.found.includes(idx)) {
          st.found.push(idx); room.scores.spotdiff[p]++;
          if (st.found.length === 3) { st.gameOver = true; st.winner = p; }
          broadcastState(room);
        }
        return;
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
  console.log(`סבא & אני 10-in-1 Online Game Arcade running on http://localhost:${PORT}`);
});
