import type { Direction, GameState, Level, Phase, Position } from "./types";

const DIRECTION_DELTA: Record<Direction, Position> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

export function isBlocked(level: Level, pos: Position, phase: Phase): boolean {
  if (pos.row < 0 || pos.row >= level.rows) return true;
  if (pos.col < 0 || pos.col >= level.cols) return true;
  const walls = phase === "A" ? level.wallsA : level.wallsB;
  return walls[pos.row]?.[pos.col] ?? true;
}

export function isAlwaysBlocked(level: Level, pos: Position): boolean {
  return isBlocked(level, pos, "A") && isBlocked(level, pos, "B");
}

export function canMove(state: GameState, dir: Direction): boolean {
  if (state.solved) return false;
  const delta = DIRECTION_DELTA[dir];
  const newPos: Position = {
    row: state.playerPos.row + delta.row,
    col: state.playerPos.col + delta.col,
  };
  return !isBlocked(state.level, newPos, state.currentPhase);
}

export function movePlayer(state: GameState, dir: Direction): GameState {
  if (!canMove(state, dir)) return state;
  const delta = DIRECTION_DELTA[dir];
  const newPos: Position = {
    row: state.playerPos.row + delta.row,
    col: state.playerPos.col + delta.col,
  };
  const solved =
    newPos.row === state.level.exit.row && newPos.col === state.level.exit.col;
  return {
    ...state,
    playerPos: newPos,
    moves: state.moves + 1,
    solved,
  };
}

export function togglePhase(state: GameState): GameState {
  if (state.solved) return state;
  return {
    ...state,
    currentPhase: state.currentPhase === "A" ? "B" : "A",
    tick: state.tick + 1,
  };
}

export function initGameState(level: Level): GameState {
  return {
    level,
    playerPos: { ...level.start },
    currentPhase: "A",
    moves: 0,
    solved: false,
    tick: 0,
  };
}
