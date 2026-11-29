const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

const C4_ROWS = 6;
const C4_COLS = 7;
const DAB_DOTS = 5; // 5x5 dots = 4x4 boxes (16 boxes total)
const SL_LAST = 36;   // Snakes & Ladders 1..36

const SL_JUMPS = {
  3: 15,   // Ladder
  7: 19,   // Ladder
  12: 24,  // Ladder
  21: 33,  // Ladder
  17: 5,   // Snake
  26: 14,  // Snake
  31: 18,  // Snake
  35: 22   // Snake
};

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
  { word: 'ASTRONAUT', emoji: '🧑‍🚀', hint: 'Someone who flies to space' },
  { word: 'PINEAPPLE', emoji: '🍍', hint: 'A spiky yellow tropical fruit' },
  { word: 'RAINBOW', emoji: '🌈', hint: 'Colorful arc in the sky after rain' },
  { word: 'SUBMARINE', emoji: '🚢', hint: 'A boat that travels underwater' },
  { word: 'BUTTERFLY', emoji: '🦋', hint: 'Colorful insect that used to be a caterpillar' },
  { word: 'CHOCOLATE', emoji: '🍫', hint: 'A sweet brown treat' },
  { word: 'KANGAROO', emoji: '🦘', hint: 'An animal from Australia that hops' },
  { word: 'VOLCANO', emoji: '🌋', hint: 'A mountain with hot lava' },
  { word: 'PENGUIN', emoji: '🐧', hint: 'A black-and-white bird that loves ice' },
  { word: 'TREASURE', emoji: '💎', hint: 'Gold and jewels hidden in a chest' },
  { word: 'HELICOPTER', emoji: '🚁', hint: 'A flying machine with spinning blades on top' },
  { word: 'WATERMELON', emoji: '🍉', hint: 'Big green fruit that is red and juicy inside' },
  { word: 'DOLPHIN', emoji: '🐬', hint: 'A smart ocean animal that jumps in waves' },
  { word: 'SPACESHIP', emoji: '🚀', hint: 'A rocket that blasts off to the moon' },
  { word: 'PANCAKES', emoji: '🥞', hint: 'Yummy round breakfast cakes with syrup' },
  { word: 'GIRAFFE', emoji: '🦒', hint: 'Tall animal with a super long neck' }
];

// Include all 27 Hebrew letters (22 standard + 5 final letters ך, ם, ן, ף, ץ)
// and map each to its corresponding letter so both regular and final letters work seamlessly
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

const PICTIONARY_PROMPTS_EN = [
  { word: 'CAT', emoji: '🐱', hint: 'Purrs and says meow' },
  { word: 'SUN', emoji: '☀️', hint: 'Bright and warm in the sky' },
  { word: 'HOUSE', emoji: '🏠', hint: 'A place with walls, windows, and a roof' },
  { word: 'TREE', emoji: '🌳', hint: 'Trunk, branches, and green leaves' },
  { word: 'CAR', emoji: '🚗', hint: 'Drives on roads with 4 wheels' },
  { word: 'FISH', emoji: '🐟', hint: 'Swims with fins in water' },
  { word: 'STAR', emoji: '⭐', hint: 'Shines at night with 5 points' },
  { word: 'FLOWER', emoji: '🌸', hint: 'Petals and a stem in the garden' },
  { word: 'BOAT', emoji: '⛵', hint: 'Floats and sails on water' },
  { word: 'APPLE', emoji: '🍎', hint: 'A round fruit with a leaf on top' },
  { word: 'HEART', emoji: '❤️', hint: 'Symbol of love' },
  { word: 'ICE CREAM', emoji: '🍦', hint: 'Scoop on a cone' }
];

const PICTIONARY_PROMPTS_HE = [
  { word: 'חתול', emoji: '🐱', hint: 'מגרגר ואומר מיאו' },
  { word: 'שמש', emoji: '☀️', hint: 'זורחת ומחממת בשמיים' },
  { word: 'בית', emoji: '🏠', hint: 'קירות, חלונות וגג' },
  { word: 'עץ', emoji: '🌳', hint: 'גזע ועלים ירוקים' },
  { word: 'מכונית', emoji: '🚗', hint: 'נוסעת על הכביש עם 4 גלגלים' },
  { word: 'דג', emoji: '🐟', hint: 'שוחה במים עם סנפירים' },
  { word: 'כוכב', emoji: '⭐', hint: 'מנצנץ בשמי הלילה' },
  { word: 'פרח', emoji: '🌸', hint: 'עלי כותרת וגבעול בגינה' },
  { word: 'סירה', emoji: '⛵', hint: 'שט על המים' },
  { word: 'תפוח', emoji: '🍎', hint: 'פרי עגול עם עלה למעלה' },
  { word: 'לב', emoji: '❤️', hint: 'סימן של אהבה' },
  { word: 'גלידה', emoji: '🍦', hint: 'כדור מתוק בגביע' }
];

// Bidirectional equivalence map between regular and final Hebrew letters
const HE_EQUIV = {
  'כ': ['כ', 'ך'],
  'ך': ['כ', 'ך'],
  'מ': ['מ', 'ם'],
  'ם': ['מ', 'ם'],
  'נ': ['נ', 'ן'],
  'ן': ['נ', 'ן'],
  'פ': ['פ', 'ף'],
  'ף': ['פ', 'ף'],
  'צ': ['צ', 'ץ'],
  'ץ': ['צ', 'ץ']
};

function expandHebrewGuess(letter) {
  return HE_EQUIV[letter] || [letter];
}

function isHebrewLetterRevealed(wordChar, guessedList) {
  if (guessedList.includes(wordChar)) return true;
  const equivs = HE_EQUIV[wordChar] || [wordChar];
  return equivs.some((alt) => guessedList.includes(alt));
}

function cleanHebrewInput(raw) {
  return String(raw || '')
    .split('')
    .filter((ch) => /^[א-ת]$/.test(ch))
    .join('')
    .slice(0, 12);
}

const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

// --- CONNECT 4 HELPERS ---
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

// --- TIC-TAC-TOE HELPERS ---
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

// --- MEMORY MATCH HELPERS ---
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

// --- HANGMAN HELPERS ---
function pickRandomHangmanWord(lang = 'en') {
  const list = lang === 'he' ? HANGMAN_WORDS_HE : HANGMAN_WORDS_EN;
  return list[Math.floor(Math.random() * list.length)];
}

// --- PICTIONARY / DRAWING HELPERS ---
function pickRandomPictionaryPrompt(lang = 'en') {
  const list = lang === 'he' ? PICTIONARY_PROMPTS_HE : PICTIONARY_PROMPTS_EN;
  return list[Math.floor(Math.random() * list.length)];
}

// --- CHECKERS HELPERS (8x8) ---
function initCheckersBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = 2;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  return b;
}

function ownerOfChecker(piece) {
  if (piece === 1 || piece === 3) return 1;
  if (piece === 2 || piece === 4) return 2;
  return 0;
}

function isKingChecker(piece) {
  return piece === 3 || piece === 4;
}

function getCheckerDirs(piece) {
  if (isKingChecker(piece)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  if (piece === 1) return [[-1, -1], [-1, 1]];
  if (piece === 2) return [[1, -1], [1, 1]];
  return [];
}

function getPieceJumps(board, r, c) {
  const piece = board[r][c];
  const player = ownerOfChecker(piece);
  if (!player) return [];
  const opp = player === 1 ? 2 : 1;
  const jumps = [];
  for (const [dr, dc] of getCheckerDirs(piece)) {
    const mr = r + dr;
    const mc = c + dc;
    const lr = r + dr * 2;
    const lc = c + dc * 2;
    if (lr >= 0 && lr < 8 && lc >= 0 && lc < 8) {
      if (ownerOfChecker(board[mr][mc]) === opp && board[lr][lc] === 0) {
        jumps.push({ fromR: r, fromC: c, toR: lr, toC: lc, capR: mr, capC: mc });
      }
    }
  }
  return jumps;
}

function getPieceSimpleMoves(board, r, c) {
  const piece = board[r][c];
  if (!ownerOfChecker(piece)) return [];
  const moves = [];
  for (const [dr, dc] of getCheckerDirs(piece)) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === 0) {
      moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
    }
  }
  return moves;
}

function getAllLegalCheckerMoves(board, player, forcedFrom = null) {
  let jumps = [];
  let simples = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (ownerOfChecker(board[r][c]) === player) {
        if (forcedFrom && (forcedFrom.r !== r || forcedFrom.c !== c)) continue;
        jumps = jumps.concat(getPieceJumps(board, r, c));
        if (!forcedFrom) {
          simples = simples.concat(getPieceSimpleMoves(board, r, c));
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : simples;
}

// --- GAME STATE FACTORY ---
function createFreshGameState(gameType, starter = 1, extra = {}) {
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
  if (gameType === 'dots') {
    const boxesCount = DAB_DOTS - 1;
    return {
      dots: DAB_DOTS,
      hEdges: Array.from({ length: DAB_DOTS }, () => Array(boxesCount).fill(0)),
      vEdges: Array.from({ length: boxesCount }, () => Array(DAB_DOTS).fill(0)),
      boxes: Array.from({ length: boxesCount }, () => Array(boxesCount).fill(0)),
      boxCounts: { 1: 0, 2: 0 },
      currentTurn: starter,
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'hangman') {
    const lang = extra.lang === 'he' ? 'he' : 'en';
    const item = pickRandomHangmanWord(lang);
    return {
      lang,
      secretWord: item.word,
      emoji: item.emoji,
      hint: item.hint,
      guessed: [],
      wrongCount: 0,
      maxWrong: 6,
      phase: 'playing',
      setter: starter === 1 ? 2 : 1,
      guesser: starter,
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'checkers') {
    return {
      board: initCheckersBoard(),
      currentTurn: starter,
      roundStarter: starter,
      forcedFrom: null,
      lastMove: null,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'snakes') {
    return {
      positions: { 1: 1, 2: 1 },
      lastDice: null,
      lastEventText: 'Tap Roll Dice to start racing to 36!',
      currentTurn: starter,
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
  if (gameType === 'drawing') {
    const lang = extra.lang === 'he' ? 'he' : 'en';
    const prompt = pickRandomPictionaryPrompt(lang);
    return {
      lang,
      drawer: starter,
      guesser: starter === 1 ? 2 : 1,
      secretWord: prompt.word,
      emoji: prompt.emoji,
      hint: prompt.hint,
      strokes: [],
      roundStarter: starter,
      gameOver: false,
      winner: 0
    };
  }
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
  const allowed = [
    'connect4',
    'tictactoe',
    'memory',
    'dots',
    'hangman',
    'checkers',
    'snakes',
    'drawing'
  ];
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

function sanitizeHangmanStateForPlayer(st, playerNum) {
  const isHeb = (st.lang || 'en') === 'he';
  const revealAll = st.gameOver || (st.phase === 'setup' && st.setter === playerNum);
  const maskedChars = st.secretWord.split('').map((ch) => {
    const shown = revealAll || (isHeb ? isHebrewLetterRevealed(ch, st.guessed) : st.guessed.includes(ch));
    return shown ? ch : '_';
  });
  return {
    lang: st.lang || 'en',
    maskedChars,
    wordLength: st.secretWord.length,
    emoji: st.emoji,
    hint: st.hint,
    guessed: st.guessed,
    wrongCount: st.wrongCount,
    maxWrong: st.maxWrong,
    phase: st.phase,
    setter: st.setter,
    guesser: st.guesser,
    roundStarter: st.roundStarter,
    gameOver: st.gameOver,
    winner: st.winner
  };
}

function sanitizeDrawingStateForPlayer(st, playerNum) {
  const canSeeWord = st.gameOver || st.drawer === playerNum;
  return {
    lang: st.lang || 'en',
    drawer: st.drawer,
    guesser: st.guesser,
    secretWord: canSeeWord ? st.secretWord : null,
    emoji: st.emoji,
    hint: st.hint,
    strokes: st.strokes,
    roundStarter: st.roundStarter,
    gameOver: st.gameOver,
    winner: st.winner
  };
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

  if (room.gameType === 'hangman') {
    sendJSON(room.p1, { ...basePayload, state: sanitizeHangmanStateForPlayer(room.state, 1) });
    sendJSON(room.p2, { ...basePayload, state: sanitizeHangmanStateForPlayer(room.state, 2) });
    return;
  }

  if (room.gameType === 'drawing') {
    sendJSON(room.p1, { ...basePayload, state: sanitizeDrawingStateForPlayer(room.state, 1) });
    sendJSON(room.p2, { ...basePayload, state: sanitizeDrawingStateForPlayer(room.state, 2) });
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
          dots: { 1: 0, 2: 0 },
          hangman: { 1: 0, 2: 0 },
          checkers: { 1: 0, 2: 0 },
          snakes: { 1: 0, 2: 0 },
          drawing: { 1: 0, 2: 0 }
        },
        state: createFreshGameState(gameType, 1, { lang: msg.lang }),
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
      room.state = createFreshGameState(nextGame, 1, { lang: msg.lang || 'en' });
      broadcastState(room);
      return;
    }

    if (msg.type === 'RESET') {
      clearMemoryTimer(room);
      const prevStarter = room.state.roundStarter || 1;
      const nextStarter = prevStarter === 1 ? 2 : 1;
      const keepLang = room.state.lang || 'en';
      room.state = createFreshGameState(room.gameType, nextStarter, { lang: keepLang });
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

      // 1. CONNECT 4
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

      // 2. TIC-TAC-TOE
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

      // 3. MEMORY MATCH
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

      // 4. DOTS AND BOXES
      if (room.gameType === 'dots') {
        if (st.gameOver || p !== st.currentTurn) return;
        const orientation = msg.orientation;
        const r = Number(msg.r);
        const c = Number(msg.c);
        const boxesCount = st.dots - 1;

        if (orientation === 'h') {
          if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= st.dots || c < 0 || c >= boxesCount) return;
          if (st.hEdges[r][c] !== 0) return;
          st.hEdges[r][c] = p;
        } else if (orientation === 'v') {
          if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= boxesCount || c < 0 || c >= st.dots) return;
          if (st.vEdges[r][c] !== 0) return;
          st.vEdges[r][c] = p;
        } else {
          return;
        }

        let completedAny = false;
        for (let br = 0; br < boxesCount; br++) {
          for (let bc = 0; bc < boxesCount; bc++) {
            if (st.boxes[br][bc] === 0) {
              const top = st.hEdges[br][bc] !== 0;
              const bottom = st.hEdges[br + 1][bc] !== 0;
              const left = st.vEdges[br][bc] !== 0;
              const right = st.vEdges[br][bc + 1] !== 0;
              if (top && bottom && left && right) {
                st.boxes[br][bc] = p;
                st.boxCounts[p]++;
                completedAny = true;
              }
            }
          }
        }

        const totalBoxes = boxesCount * boxesCount;
        if (st.boxCounts[1] + st.boxCounts[2] === totalBoxes) {
          st.gameOver = true;
          if (st.boxCounts[1] > st.boxCounts[2]) {
            st.winner = 1;
            room.scores.dots[1]++;
          } else if (st.boxCounts[2] > st.boxCounts[1]) {
            st.winner = 2;
            room.scores.dots[2]++;
          } else {
            st.winner = 0;
          }
        } else if (!completedAny) {
          st.currentTurn = p === 1 ? 2 : 1;
        }

        broadcastState(room);
        return;
      }

      // 5. HANGMAN / EMOJI WORD GUESS (ENGLISH & HEBREW WITH ALL 27 LETTERS)
      if (room.gameType === 'hangman') {
        if (msg.action === 'SWITCH_LANG') {
          const nextLang = msg.lang === 'he' ? 'he' : 'en';
          const item = pickRandomHangmanWord(nextLang);
          st.lang = nextLang;
          st.secretWord = item.word;
          st.emoji = item.emoji;
          st.hint = item.hint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'SET_CUSTOM' && !st.gameOver) {
          const targetLang = msg.lang === 'he' ? 'he' : (st.lang || 'en');
          let cleanWord = '';
          if (targetLang === 'he') {
            cleanWord = cleanHebrewInput(msg.word);
          } else {
            cleanWord = String(msg.word || '')
              .toUpperCase()
              .replace(/[^A-Z]/g, '')
              .slice(0, 12);
          }
          if (cleanWord.length < 2) return;
          const cleanEmoji = String(msg.emoji || '❓').slice(0, 6);
          const cleanHint = String(msg.hint || (targetLang === 'he' ? 'מילה סודית!' : 'Custom secret word!')).trim().slice(0, 60);
          st.lang = targetLang;
          st.secretWord = cleanWord;
          st.emoji = cleanEmoji;
          st.hint = cleanHint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.setter = p;
          st.guesser = p === 1 ? 2 : 1;
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'NEW_RANDOM') {
          const curLang = st.lang || 'en';
          const item = pickRandomHangmanWord(curLang);
          const nextGuesser = st.guesser === 1 ? 2 : 1;
          st.secretWord = item.word;
          st.emoji = item.emoji;
          st.hint = item.hint;
          st.guessed = [];
          st.wrongCount = 0;
          st.phase = 'playing';
          st.setter = nextGuesser === 1 ? 2 : 1;
          st.guesser = nextGuesser;
          st.roundStarter = nextGuesser;
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'GUESS') {
          if (st.gameOver || st.phase !== 'playing') return;
          if (p !== st.guesser) return;
          const curLang = st.lang || 'en';
          const rawLetter = String(msg.letter || '');

          if (curLang === 'he') {
            if (!/^[א-ת]$/.test(rawLetter)) return;
            const variants = expandHebrewGuess(rawLetter);
            if (variants.some((v) => st.guessed.includes(v))) return;
            st.guessed.push(rawLetter);
            const matchedInWord = st.secretWord.split('').some((ch) => variants.includes(ch));
            if (!matchedInWord) {
              st.wrongCount++;
            }
            const allRevealed = st.secretWord.split('').every((ch) => isHebrewLetterRevealed(ch, st.guessed));
            if (allRevealed) {
              st.gameOver = true;
              st.winner = st.guesser;
              room.scores.hangman[st.guesser]++;
            } else if (st.wrongCount >= st.maxWrong) {
              st.gameOver = true;
              st.winner = st.setter;
              room.scores.hangman[st.setter]++;
            }
          } else {
            const letter = rawLetter.toUpperCase();
            if (!/^[A-Z]$/.test(letter)) return;
            if (st.guessed.includes(letter)) return;
            st.guessed.push(letter);
            if (!st.secretWord.includes(letter)) {
              st.wrongCount++;
            }
            const allRevealed = st.secretWord.split('').every((ch) => st.guessed.includes(ch));
            if (allRevealed) {
              st.gameOver = true;
              st.winner = st.guesser;
              room.scores.hangman[st.guesser]++;
            } else if (st.wrongCount >= st.maxWrong) {
              st.gameOver = true;
              st.winner = st.setter;
              room.scores.hangman[st.setter]++;
            }
          }
          broadcastState(room);
          return;
        }
      }

      // 6. CHECKERS (DRAUGHTS)
      if (room.gameType === 'checkers') {
        if (st.gameOver || p !== st.currentTurn) return;
        const fromR = Number(msg.fromR);
        const fromC = Number(msg.fromC);
        const toR = Number(msg.toR);
        const toC = Number(msg.toC);

        const legalMoves = getAllLegalCheckerMoves(st.board, p, st.forcedFrom);
        const chosen = legalMoves.find(
          (m) => m.fromR === fromR && m.fromC === fromC && m.toR === toR && m.toC === toC
        );
        if (!chosen) return;

        let piece = st.board[fromR][fromC];
        st.board[fromR][fromC] = 0;
        let wasCapture = false;
        if (chosen.capR !== undefined) {
          st.board[chosen.capR][chosen.capC] = 0;
          wasCapture = true;
        }

        let crowned = false;
        if (piece === 1 && toR === 0) {
          piece = 3;
          crowned = true;
        } else if (piece === 2 && toR === 7) {
          piece = 4;
          crowned = true;
        }
        st.board[toR][toC] = piece;
        st.lastMove = { fromR, fromC, toR, toC };

        if (wasCapture && !crowned) {
          const nextJumps = getPieceJumps(st.board, toR, toC);
          if (nextJumps.length > 0) {
            st.forcedFrom = { r: toR, c: toC };
            broadcastState(room);
            return;
          }
        }

        st.forcedFrom = null;
        const nextPlayer = p === 1 ? 2 : 1;
        const oppMoves = getAllLegalCheckerMoves(st.board, nextPlayer, null);
        if (oppMoves.length === 0) {
          st.gameOver = true;
          st.winner = p;
          room.scores.checkers[p]++;
        } else {
          st.currentTurn = nextPlayer;
        }
        broadcastState(room);
        return;
      }

      // 7. SNAKES & LADDERS
      if (room.gameType === 'snakes') {
        if (st.gameOver || p !== st.currentTurn) return;
        if (msg.action !== 'ROLL') return;

        const roll = Math.floor(Math.random() * 6) + 1;
        st.lastDice = roll;
        const rollerName = p === 1 ? room.p1Name : room.p2Name;
        let pos = st.positions[p] + roll;

        if (pos > SL_LAST) {
          const bounce = pos - SL_LAST;
          pos = SL_LAST - bounce;
        }

        let note = `🎲 ${rollerName} rolled a ${roll} → moved to ${pos}!`;
        if (SL_JUMPS[pos]) {
          const dest = SL_JUMPS[pos];
          if (dest > pos) {
            note = `🎲 ${rollerName} rolled ${roll}, hit a 🪜 LADDER (${pos} → ${dest})!`;
          } else {
            note = `🎲 ${rollerName} rolled ${roll}, slid down a 🐍 SNAKE (${pos} → ${dest})!`;
          }
          pos = dest;
        }

        st.positions[p] = pos;
        st.lastEventText = note;

        if (pos === SL_LAST) {
          st.gameOver = true;
          st.winner = p;
          room.scores.snakes[p]++;
        } else {
          st.currentTurn = p === 1 ? 2 : 1;
        }
        broadcastState(room);
        return;
      }

      // 8. DRAW & GUESS (ENGLISH & HEBREW)
      if (room.gameType === 'drawing') {
        if (msg.action === 'SWITCH_LANG') {
          const nextLang = msg.lang === 'he' ? 'he' : 'en';
          const prompt = pickRandomPictionaryPrompt(nextLang);
          st.lang = nextLang;
          st.secretWord = prompt.word;
          st.emoji = prompt.emoji;
          st.hint = prompt.hint;
          st.strokes = [];
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
        }

        if (msg.action === 'STROKE') {
          if (st.gameOver || p !== st.drawer) return;
          if (!Array.isArray(st.strokes)) st.strokes = [];
          if (st.strokes.length > 600) st.strokes.shift();
          st.strokes.push({
            color: String(msg.color || '#102a43').slice(0, 12),
            size: Math.max(2, Math.min(18, Number(msg.size) || 5)),
            x1: Number(msg.x1),
            y1: Number(msg.y1),
            x2: Number(msg.x2),
            y2: Number(msg.y2)
          });
          broadcastState(room);
          return;
        }

        if (msg.action === 'CLEAR') {
          if (p !== st.drawer) return;
          st.strokes = [];
          broadcastState(room);
          return;
        }

        if (msg.action === 'GUESS_WORD') {
          if (st.gameOver || p !== st.guesser) return;
          const curLang = st.lang || 'en';
          const cleanGuess = curLang === 'he'
            ? cleanHebrewInput(msg.guess)
            : String(msg.guess || '').toUpperCase().replace(/[^A-Z\s]/g, '').trim();
          const targetClean = curLang === 'he'
            ? cleanHebrewInput(st.secretWord)
            : st.secretWord.toUpperCase().replace(/[^A-Z\s]/g, '').trim();

          if (!cleanGuess) return;
          if (cleanGuess === targetClean) {
            st.gameOver = true;
            st.winner = st.guesser;
            room.scores.drawing[st.guesser]++;
          }
          broadcastState(room);
          return;
        }

        if (msg.action === 'NEW_PROMPT') {
          const curLang = st.lang || 'en';
          const nextDrawer = st.drawer === 1 ? 2 : 1;
          const prompt = pickRandomPictionaryPrompt(curLang);
          st.drawer = nextDrawer;
          st.guesser = nextDrawer === 1 ? 2 : 1;
          st.roundStarter = nextDrawer;
          st.secretWord = prompt.word;
          st.emoji = prompt.emoji;
          st.hint = prompt.hint;
          st.strokes = [];
          st.gameOver = false;
          st.winner = 0;
          broadcastState(room);
          return;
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
  console.log(`סבא & אני 8-in-1 Game Arcade (All 27 Hebrew Letters) running on http://localhost:${PORT}`);
});
