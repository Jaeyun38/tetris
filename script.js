const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const EMPTY = 0;
const SHAPES = {
  I: [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
  J: [
    [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],
  L: [
    [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 0],
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
  ],
  O: [
    [
      [1, 1],
      [1, 1],
    ],
  ],
  S: [
    [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 0, 1],
    ],
  ],
  T: [
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
};
const COLORS = {
  I: "#58a6ff",
  J: "#f778ba",
  L: "#f78166",
  O: "#f2cc60",
  S: "#3fb950",
  T: "#8e7dfc",
};
const PIECE_SET = Object.keys(SHAPES); // 6 pieces only (no Z)

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");

let board = createMatrix(COLS, ROWS);
let current = null;
let position = { x: 3, y: 0 };
let nextPiece = randomPiece();
let dropCounter = 0;
let dropInterval = 700;
let lastTime = 0;
let running = false;
let score = 0;
let lines = 0;

function createMatrix(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(EMPTY));
}

function randomPiece() {
  const type = PIECE_SET[Math.floor(Math.random() * PIECE_SET.length)];
  return { type, shape: SHAPES[type][0] };
}

function collide(matrix, piece, offset) {
  for (let y = 0; y < piece.length; y++) {
    for (let x = 0; x < piece[y].length; x++) {
      if (piece[y][x] !== EMPTY) {
        const mY = y + offset.y;
        const mX = x + offset.x;
        if (mY < 0 || mY >= ROWS || mX < 0 || mX >= COLS || matrix[mY][mX] !== EMPTY) {
          return true;
        }
      }
    }
  }
  return false;
}

function merge(matrix, piece, offset, type) {
  for (let y = 0; y < piece.length; y++) {
    for (let x = 0; x < piece[y].length; x++) {
      if (piece[y][x] !== EMPTY) {
        matrix[y + offset.y][x + offset.x] = type;
      }
    }
  }
}

function rotate(matrix) {
  const size = matrix.length;
  const result = matrix.map((row, i) => row.map((_, j) => matrix[size - j - 1][i]));
  return result;
}

function clearLines() {
  let cleared = 0;
  board = board.filter((row) => row.some((cell) => cell === EMPTY) || ++cleared === 0);
  while (board.length < ROWS) {
    board.unshift(Array(COLS).fill(EMPTY));
  }
  if (cleared) {
    score += cleared * 100;
    lines += cleared;
    updateStats();
  }
}

function drawCell(x, y, type, context) {
  const color = COLORS[type] || "#161b22";
  context.fillStyle = color;
  context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
  context.strokeStyle = "rgba(0,0,0,0.35)";
  context.lineWidth = 2;
  context.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  board.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== EMPTY) {
        drawCell(x, y, value, ctx);
      } else {
        ctx.fillStyle = "#0b0f14";
        ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        ctx.strokeStyle = "#111820";
        ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
      }
    });
  });

  if (current) {
    current.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== EMPTY) {
          drawCell(x + position.x, y + position.y, current.type, ctx);
        }
      });
    });
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!nextPiece) return;
  const piece = nextPiece.shape;
  const offsetX = Math.floor((4 - piece[0].length) / 2);
  const offsetY = Math.floor((4 - piece.length) / 2);
  piece.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== EMPTY) {
        drawCell(x + offsetX, y + offsetY, nextPiece.type, nextCtx);
      }
    });
  });
}

function drop() {
  position.y++;
  if (collide(board, current.shape, position)) {
    position.y--;
    merge(board, current.shape, position, current.type);
    clearLines();
    spawnPiece();
    if (collide(board, current.shape, position)) {
      statusEl.textContent = "Game over";
      running = false;
    }
  }
  dropCounter = 0;
  draw();
}

function move(offset) {
  position.x += offset;
  if (collide(board, current.shape, position)) {
    position.x -= offset;
  } else {
    draw();
  }
}

function playerRotate() {
  const nextRotation = rotate(current.shape);
  const prev = current.shape;
  current.shape = nextRotation;
  if (collide(board, current.shape, position)) {
    position.x += position.x > COLS / 2 ? -1 : 1;
    if (collide(board, current.shape, position)) {
      current.shape = prev;
      position.x = Math.max(0, Math.min(position.x, COLS - current.shape[0].length));
    }
  }
  draw();
}

function hardDrop() {
  while (!collide(board, current.shape, position)) {
    position.y++;
  }
  position.y--;
  drop();
}

function update(time = 0) {
  if (!running) return;
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;
  if (dropCounter > dropInterval) {
    drop();
  }
  requestAnimationFrame(update);
}

function updateStats() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
}

function spawnPiece() {
  current = nextPiece;
  position = { x: 3, y: 0 };
  nextPiece = randomPiece();
  drawNext();
}

function startGame() {
  board = createMatrix(COLS, ROWS);
  score = 0;
  lines = 0;
  dropInterval = 700;
  running = true;
  statusEl.textContent = "Playing";
  nextPiece = randomPiece();
  spawnPiece();
  updateStats();
  draw();
  lastTime = 0;
  dropCounter = 0;
  requestAnimationFrame(update);
}

function resetGame() {
  running = false;
  board = createMatrix(COLS, ROWS);
  current = null;
  nextPiece = randomPiece();
  position = { x: 3, y: 0 };
  score = 0;
  lines = 0;
  statusEl.textContent = "Ready";
  updateStats();
  draw();
  drawNext();
}

startBtn.addEventListener("click", () => {
  if (!running) {
    startGame();
  }
});

resetBtn.addEventListener("click", resetGame);

document.addEventListener("keydown", (event) => {
  if (!running) return;
  switch (event.code) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      drop();
      break;
    case "ArrowUp":
      playerRotate();
      break;
    case "Space":
      hardDrop();
      break;
    default:
      break;
  }
});

resetGame();
