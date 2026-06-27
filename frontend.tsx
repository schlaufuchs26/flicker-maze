import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  canMove,
  initGameState,
  isAlwaysBlocked,
  isBlocked,
  movePlayer,
  togglePhase,
} from "./engine";
import levels from "./levels";
import type { Direction, GameState, Phase } from "./types";

const PHASE_DURATION_MS = 1800;
const CELL_SIZE = 48;
const GAP = 2;

function cellColor(
  level: GameState["level"],
  row: number,
  col: number,
  phase: Phase,
): string {
  const pos = { row, col };
  if (isAlwaysBlocked(level, pos)) return "#1a1a2e";
  if (isBlocked(level, pos, phase)) {
    return phase === "A" ? "#3d1a2e" : "#1a2e3d";
  }
  return "#16213e";
}

function borderColor(
  level: GameState["level"],
  row: number,
  col: number,
): string {
  const pos = { row, col };
  if (isAlwaysBlocked(level, pos)) return "#2a2a4e";
  if (isBlocked(level, pos, "A") || isBlocked(level, pos, "B")) {
    return "#4a3a6e";
  }
  return "#2a4a6e";
}

function getCellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

export function App() {
  const firstLevel = levels[0];
  if (!firstLevel) throw new Error("No levels defined");
  const [state, setState] = useState<GameState>(() =>
    initGameState(firstLevel),
  );
  const [levelIdx, setLevelIdx] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const lastToggleRef = useRef(Date.now());

  // Phase timer
  useEffect(() => {
    if (state.solved) return;
    let raf = 0;
    const tick = () => {
      const elapsed = Date.now() - lastToggleRef.current;
      const progress = Math.min(elapsed / PHASE_DURATION_MS, 1);
      setPhaseProgress(progress);
      if (elapsed >= PHASE_DURATION_MS) {
        lastToggleRef.current = Date.now();
        setState((s) => togglePhase(s));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.solved]);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (state.solved) return;
      const dirMap: Record<string, Direction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
      };
      const dir = dirMap[e.key];
      if (dir) {
        e.preventDefault();
        if (canMove(state, dir)) {
          setState((s) => movePlayer(s, dir));
        }
      }
      if (e.key === " ") {
        e.preventDefault();
        lastToggleRef.current = Date.now();
        setState((s) => togglePhase(s));
      }
    },
    [state],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const restart = useCallback(() => {
    lastToggleRef.current = Date.now();
    setState(initGameState(state.level));
  }, [state.level]);

  const selectLevel = useCallback((idx: number) => {
    const lvl = levels[idx];
    if (!lvl) return;
    setLevelIdx(idx);
    lastToggleRef.current = Date.now();
    setState(initGameState(lvl));
  }, []);

  const { level, playerPos, currentPhase, moves, solved } = state;
  const gridWidth = level.cols * (CELL_SIZE + GAP) - GAP;

  return (
    <div style={{ textAlign: "center", userSelect: "none" }}>
      <h1 style={{ fontSize: "1.6rem", marginBottom: "0.25rem" }}>
        ⚡ Flicker Maze
      </h1>
      <p
        style={{
          color: "var(--muted)",
          marginBottom: "0.75rem",
          fontSize: "0.9rem",
        }}
      >
        Level {level.id}: {level.name}
      </p>

      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          justifyContent: "center",
          marginBottom: "0.75rem",
          flexWrap: "wrap",
        }}
      >
        {levels.map((l, i) => (
          <button
            key={l.id}
            type="button"
            onClick={() => selectLevel(i)}
            style={{
              background: i === levelIdx ? "var(--accent)" : "var(--surface)",
              color: i === levelIdx ? "var(--bg)" : "var(--text)",
              border: "1px solid var(--surface)",
              padding: "4px 12px",
              fontSize: "0.8rem",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            {l.id}
          </button>
        ))}
      </div>

      <div style={{ marginBottom: "0.5rem", fontSize: "0.85rem" }}>
        Phase:{" "}
        <span
          style={{
            color: currentPhase === "A" ? "#ff6b8a" : "#6bb5ff",
            fontWeight: 700,
          }}
        >
          {currentPhase}
        </span>
        <span style={{ marginLeft: "1rem", color: "var(--muted)" }}>
          Moves: {moves}
        </span>
      </div>

      {/* Phase timer bar */}
      <div
        style={{
          width: gridWidth,
          height: 4,
          background: "var(--surface)",
          borderRadius: 2,
          margin: "0 auto 0.75rem",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${(1 - phaseProgress) * 100}%`,
            height: "100%",
            background: currentPhase === "A" ? "#ff6b8a" : "#6bb5ff",
            borderRadius: 2,
            transition: "width 80ms linear",
          }}
        />
      </div>

      {/* Grid */}
      <div
        style={{
          display: "inline-grid",
          gridTemplateColumns: `repeat(${level.cols}, ${CELL_SIZE}px)`,
          gridTemplateRows: `repeat(${level.rows}, ${CELL_SIZE}px)`,
          gap: GAP,
          background: "var(--surface)",
          padding: GAP,
          borderRadius: 8,
          position: "relative",
        }}
      >
        {Array.from({ length: level.rows }, (_, r) =>
          Array.from({ length: level.cols }, (_, c) => {
            const isPlayer = playerPos.row === r && playerPos.col === c;
            const isStart = level.start.row === r && level.start.col === c;
            const isExit = level.exit.row === r && level.exit.col === c;
            const bg = cellColor(level, r, c, currentPhase);
            const bd = borderColor(level, r, c);

            return (
              <div
                key={getCellKey(r, c)}
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  background: bg,
                  borderRadius: 4,
                  border: `1px solid ${bd}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "background 0.25s, border-color 0.25s",
                  fontSize: "1.1rem",
                  position: "relative",
                }}
              >
                {isStart && !isPlayer && (
                  <span style={{ opacity: 0.3, fontSize: "0.85rem" }}>S</span>
                )}
                {isExit && !isPlayer && (
                  <span
                    style={{
                      opacity: 0.5,
                      fontSize: "0.85rem",
                      color: "#ffd700",
                    }}
                  >
                    ★
                  </span>
                )}
                {isPlayer && (
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: solved ? "#ffd700" : "#f0a040",
                      boxShadow: solved
                        ? "0 0 12px #ffd700"
                        : "0 0 8px #f0a040",
                      transition: "background 0.3s, box-shadow 0.3s",
                    }}
                  />
                )}
              </div>
            );
          }),
        )}
      </div>

      <div
        style={{
          marginTop: "0.75rem",
          color: "var(--muted)",
          fontSize: "0.8rem",
        }}
      >
        Arrow keys / WASD to move · Space to toggle phase
      </div>

      {/* Win overlay */}
      {solved && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              padding: "2rem 3rem",
              borderRadius: 12,
              textAlign: "center",
              border: "1px solid var(--accent)",
            }}
          >
            <h2 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
              🎉 Level Complete!
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: "1rem" }}>
              Solved in {moves} moves
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                justifyContent: "center",
              }}
            >
              <button
                type="button"
                onClick={restart}
                style={{
                  background: "var(--surface)",
                  color: "var(--text)",
                  border: "1px solid var(--muted)",
                  padding: "8px 20px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
              >
                Replay
              </button>
              {levelIdx < levels.length - 1 && (
                <button
                  type="button"
                  onClick={() => selectLevel(levelIdx + 1)}
                  style={{
                    background: "var(--accent)",
                    color: "var(--bg)",
                    border: "none",
                    padding: "8px 20px",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                  }}
                >
                  Next Level
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const el = document.getElementById("root");
if (el) {
  const root = createRoot(el);
  root.render(<App />);
}
