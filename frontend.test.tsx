import { describe, expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { App } from "./frontend";

describe("App", () => {
  test("renders the game title", () => {
    render(<App />);
    expect(screen.getByText("⚡ Flicker Maze")).toBeInTheDocument();
  });

  test("renders level info", () => {
    render(<App />);
    expect(screen.getByText("Level 1: First Flicker")).toBeInTheDocument();
  });

  test("renders phase indicator", () => {
    render(<App />);
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  test("renders controls hint", () => {
    render(<App />);
    expect(
      screen.getByText("Arrow keys / WASD to move · Space to toggle phase"),
    ).toBeInTheDocument();
  });

  test("renders level buttons", () => {
    render(<App />);
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(String(i))).toBeInTheDocument();
    }
  });
});
