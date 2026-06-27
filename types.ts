export type Phase = "A" | "B";

export interface Position {
  row: number;
  col: number;
}

export interface Level {
  id: number;
  name: string;
  rows: number;
  cols: number;
  start: Position;
  exit: Position;
  wallsA: boolean[][];
  wallsB: boolean[][];
}

export interface GameState {
  level: Level;
  playerPos: Position;
  currentPhase: Phase;
  moves: number;
  solved: boolean;
  tick: number;
}

export type Direction = "up" | "down" | "left" | "right";
