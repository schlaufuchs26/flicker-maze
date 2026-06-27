import { describe, expect, test } from "bun:test";
import {
  canMove,
  initGameState,
  isAlwaysBlocked,
  isBlocked,
  movePlayer,
  togglePhase,
} from "./engine";
import type { Level } from "./types";

const testLevel: Level = {
  id: 0,
  name: "test",
  rows: 3,
  cols: 3,
  start: { row: 0, col: 0 },
  exit: { row: 2, col: 2 },
  wallsA: [
    [false, true, false],
    [false, false, true],
    [false, false, false],
  ],
  wallsB: [
    [false, false, true],
    [true, false, false],
    [false, true, false],
  ],
};

// Permanent wall at (0,1) is blocked in both phases? No — A true, B false → only blocked in A.
// Actually let me trace: wallsA[0][1]=true, wallsB[0][1]=false → blocked in A only.
// wallsA[1][2]=true, wallsB[1][2]=false → blocked in A only.
// wallsB[0][2]=true, wallsA[0][2]=false → blocked in B only.
// wallsB[1][0]=true, wallsA[1][0]=false → blocked in B only.
// wallsB[2][1]=true, wallsA[2][1]=false → blocked in B only.

describe("isBlocked", () => {
  test("returns true for out-of-bounds positions", () => {
    expect(isBlocked(testLevel, { row: -1, col: 0 }, "A")).toBe(true);
    expect(isBlocked(testLevel, { row: 3, col: 0 }, "A")).toBe(true);
    expect(isBlocked(testLevel, { row: 0, col: -1 }, "B")).toBe(true);
    expect(isBlocked(testLevel, { row: 0, col: 3 }, "B")).toBe(true);
  });

  test("returns true when wall exists in the given phase", () => {
    expect(isBlocked(testLevel, { row: 0, col: 1 }, "A")).toBe(true);
    expect(isBlocked(testLevel, { row: 0, col: 1 }, "B")).toBe(false);
    expect(isBlocked(testLevel, { row: 0, col: 2 }, "A")).toBe(false);
    expect(isBlocked(testLevel, { row: 0, col: 2 }, "B")).toBe(true);
  });

  test("returns false for open cells", () => {
    expect(isBlocked(testLevel, { row: 0, col: 0 }, "A")).toBe(false);
    expect(isBlocked(testLevel, { row: 2, col: 2 }, "A")).toBe(false);
    expect(isBlocked(testLevel, { row: 2, col: 2 }, "B")).toBe(false);
  });
});

describe("isAlwaysBlocked", () => {
  test("returns true only when blocked in both phases", () => {
    // (0,1): blocked in A, not B → not always blocked
    expect(isAlwaysBlocked(testLevel, { row: 0, col: 1 })).toBe(false);
    // (0,0): open in both → not always blocked
    expect(isAlwaysBlocked(testLevel, { row: 0, col: 0 })).toBe(false);
  });

  test("returns false for cells open in at least one phase", () => {
    // (0,2): blocked in B, open in A → not always blocked
    expect(isAlwaysBlocked(testLevel, { row: 0, col: 2 })).toBe(false);
    // (1,0): blocked in B, open in A → not always blocked
    expect(isAlwaysBlocked(testLevel, { row: 1, col: 0 })).toBe(false);
  });
});

describe("initGameState", () => {
  test("creates initial state from level", () => {
    const state = initGameState(testLevel);
    expect(state.playerPos).toEqual({ row: 0, col: 0 });
    expect(state.currentPhase).toBe("A");
    expect(state.moves).toBe(0);
    expect(state.solved).toBe(false);
    expect(state.tick).toBe(0);
  });
});

describe("canMove", () => {
  test("allows moving to open adjacent cell", () => {
    const state = initGameState(testLevel);
    // From (0,0) going down to (1,0): phase A, (1,0) is open in A
    expect(canMove(state, "down")).toBe(true);
  });

  test("blocks moving into a wall in current phase", () => {
    const state = initGameState(testLevel);
    // From (0,0) going right to (0,1): phase A, (0,1) is blocked in A
    expect(canMove(state, "right")).toBe(false);
  });

  test("allows moving into cell that is blocked in other phase but not current", () => {
    // (0,2) is blocked in B but open in A
    // Player at (0,1): can't get there because (0,1) is blocked in A
    // Let's make a state where player is at (0,0) and we move right twice
    // Actually (0,1) is blocked, so can't go right from (0,0) in phase A
    // Let's check from (2,0) going right to (2,1): (2,1) is blocked in B, open in A
    const stateB = {
      ...initGameState(testLevel),
      playerPos: { row: 2, col: 0 },
    };
    expect(canMove(stateB, "right")).toBe(true);
  });

  test("blocks moving out of bounds", () => {
    const state = initGameState(testLevel);
    expect(canMove(state, "up")).toBe(false);
    expect(canMove(state, "left")).toBe(false);
  });

  test("blocks all movement when solved", () => {
    const solved = { ...initGameState(testLevel), solved: true };
    expect(canMove(solved, "down")).toBe(false);
  });
});

describe("movePlayer", () => {
  test("moves player to valid adjacent cell", () => {
    const state = initGameState(testLevel);
    const next = movePlayer(state, "down");
    expect(next.playerPos).toEqual({ row: 1, col: 0 });
    expect(next.moves).toBe(1);
  });

  test("does not move into wall", () => {
    const state = initGameState(testLevel);
    const next = movePlayer(state, "right");
    expect(next.playerPos).toEqual({ row: 0, col: 0 });
    expect(next.moves).toBe(0);
  });

  test("detects reaching exit", () => {
    // Place player next to exit
    const nearExit = {
      ...initGameState(testLevel),
      playerPos: { row: 1, col: 2 },
    };
    const next = movePlayer(nearExit, "down");
    expect(next.solved).toBe(true);
    expect(next.playerPos).toEqual({ row: 2, col: 2 });
  });

  test("does not change state when solved", () => {
    const solved = { ...initGameState(testLevel), solved: true };
    const next = movePlayer(solved, "down");
    expect(next).toEqual(solved);
  });
});

describe("togglePhase", () => {
  test("switches phase A to B", () => {
    const state = initGameState(testLevel);
    const next = togglePhase(state);
    expect(next.currentPhase).toBe("B");
    expect(next.tick).toBe(1);
  });

  test("switches phase B to A", () => {
    const state = { ...initGameState(testLevel), currentPhase: "B" as const };
    const next = togglePhase(state);
    expect(next.currentPhase).toBe("A");
  });

  test("does not toggle when solved", () => {
    const solved = { ...initGameState(testLevel), solved: true };
    const next = togglePhase(solved);
    expect(next.currentPhase).toBe("A");
  });
});
