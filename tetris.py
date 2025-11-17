import curses
import random
import time
from typing import List, Tuple

BOARD_WIDTH = 10
BOARD_HEIGHT = 20
TICK_RATE = 0.6
FAST_DROP_RATE = 0.05

Shape = List[List[Tuple[int, int]]]

# Six tetromino-like shapes (I, O, T, L, J, S)
SHAPES: List[Shape] = [
    [  # I
        [(0, 1), (1, 1), (2, 1), (3, 1)],
        [(2, 0), (2, 1), (2, 2), (2, 3)],
    ],
    [  # O
        [(1, 0), (2, 0), (1, 1), (2, 1)],
    ],
    [  # T
        [(1, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (1, 1), (2, 1), (1, 2)],
        [(0, 1), (1, 1), (2, 1), (1, 2)],
        [(1, 0), (0, 1), (1, 1), (1, 2)],
    ],
    [  # L
        [(0, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (2, 0), (1, 1), (1, 2)],
        [(0, 1), (1, 1), (2, 1), (2, 2)],
        [(1, 0), (1, 1), (0, 2), (1, 2)],
    ],
    [  # J
        [(2, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (1, 1), (1, 2), (2, 2)],
        [(0, 1), (1, 1), (2, 1), (0, 2)],
        [(0, 0), (1, 0), (1, 1), (1, 2)],
    ],
    [  # S
        [(1, 0), (2, 0), (0, 1), (1, 1)],
        [(1, 0), (1, 1), (2, 1), (2, 2)],
    ],
]


class Piece:
    def __init__(self, shape: Shape):
        self.shape = shape
        self.rotation = 0
        self.x = BOARD_WIDTH // 2 - 2
        self.y = 0

    def cells(self) -> List[Tuple[int, int]]:
        return [(self.x + cx, self.y + cy) for cx, cy in self.shape[self.rotation]]

    def rotate(self) -> None:
        self.rotation = (self.rotation + 1) % len(self.shape)

    def unrotate(self) -> None:
        self.rotation = (self.rotation - 1) % len(self.shape)


def create_board() -> List[List[int]]:
    return [[0 for _ in range(BOARD_WIDTH)] for _ in range(BOARD_HEIGHT)]


def in_bounds(x: int, y: int) -> bool:
    return 0 <= x < BOARD_WIDTH and 0 <= y < BOARD_HEIGHT


def valid_position(board: List[List[int]], piece: Piece) -> bool:
    return all(
        in_bounds(x, y) and board[y][x] == 0
        for x, y in piece.cells()
    )


def lock_piece(board: List[List[int]], piece: Piece, value: int) -> None:
    for x, y in piece.cells():
        if in_bounds(x, y):
            board[y][x] = value


def clear_lines(board: List[List[int]]) -> int:
    new_rows = [row for row in board if any(cell == 0 for cell in row)]
    cleared = BOARD_HEIGHT - len(new_rows)
    for _ in range(cleared):
        new_rows.insert(0, [0 for _ in range(BOARD_WIDTH)])
    board[:] = new_rows
    return cleared


def draw_board(stdscr, board: List[List[int]], score: int, lines: int, next_piece: Piece) -> None:
    stdscr.clear()
    stdscr.addstr(0, 0, "TETRIS (6-block version)")
    stdscr.addstr(1, 0, "Move: ← → | Rotate: ↑ | Soft drop: ↓ | Hard drop: SPACE | Pause: p")
    stdscr.addstr(2, 0, f"Score: {score}   Lines: {lines}")

    for y, row in enumerate(board):
        stdscr.addstr(y + 4, 0, "|")
        for cell in row:
            stdscr.addstr("##" if cell else " .")
        stdscr.addstr("|")

    stdscr.addstr(BOARD_HEIGHT + 5, 0, "+" + "--" * BOARD_WIDTH + "+")

    stdscr.addstr(4, 25, "Next:")
    preview_grid = [[0 for _ in range(4)] for _ in range(4)]
    for x, y in next_piece.shape[0]:
        if 0 <= x < 4 and 0 <= y < 4:
            preview_grid[y][x] = 1
    for y, row in enumerate(preview_grid):
        stdscr.addstr(5 + y, 25, "".join("##" if c else " ." for c in row))

    stdscr.refresh()


def spawn_piece() -> Piece:
    return Piece(random.choice(SHAPES))


def game_loop(stdscr) -> None:
    curses.curs_set(0)
    stdscr.nodelay(True)
    stdscr.timeout(50)

    board = create_board()
    current = spawn_piece()
    next_piece = spawn_piece()
    score = 0
    lines_cleared = 0
    drop_timer = time.time()
    fast_drop = False
    paused = False

    while True:
        ch = stdscr.getch()
        if ch != -1:
            if ch in (ord('q'), ord('Q')):
                break
            if ch in (ord('p'), ord('P')):
                paused = not paused
            if paused:
                continue
            if ch == curses.KEY_LEFT:
                current.x -= 1
                if not valid_position(board, current):
                    current.x += 1
            elif ch == curses.KEY_RIGHT:
                current.x += 1
                if not valid_position(board, current):
                    current.x -= 1
            elif ch == curses.KEY_UP:
                current.rotate()
                if not valid_position(board, current):
                    current.unrotate()
            elif ch == curses.KEY_DOWN:
                current.y += 1
                if not valid_position(board, current):
                    current.y -= 1
                else:
                    score += 1
            elif ch == ord(' '):
                while valid_position(board, current):
                    current.y += 1
                current.y -= 1
                lock_piece(board, current, 1)
                cleared = clear_lines(board)
                lines_cleared += cleared
                score += 100 * cleared + 25
                current = next_piece
                next_piece = spawn_piece()
                if not valid_position(board, current):
                    break
                drop_timer = time.time()
                continue

        if paused:
            stdscr.addstr(BOARD_HEIGHT // 2, 3, "Paused. Press P to resume.")
            stdscr.refresh()
            time.sleep(0.05)
            continue

        now = time.time()
        interval = FAST_DROP_RATE if fast_drop else TICK_RATE
        if now - drop_timer >= interval:
            current.y += 1
            drop_timer = now
            if not valid_position(board, current):
                current.y -= 1
                lock_piece(board, current, 1)
                cleared = clear_lines(board)
                lines_cleared += cleared
                score += 100 * cleared + 25
                current = next_piece
                next_piece = spawn_piece()
                if not valid_position(board, current):
                    break

        fast_drop = False
        if ch == curses.KEY_DOWN:
            fast_drop = True

        temp_board = [row[:] for row in board]
        lock_piece(temp_board, current, 1)
        draw_board(stdscr, temp_board, score, lines_cleared, next_piece)

    stdscr.nodelay(False)
    stdscr.addstr(BOARD_HEIGHT // 2, 2, "Game Over! Press any key to exit.")
    stdscr.refresh()
    stdscr.getch()


def main() -> None:
    curses.wrapper(game_loop)


if __name__ == "__main__":
    main()
