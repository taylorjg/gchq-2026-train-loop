import { useCallback, useState } from "react";
import { Board } from "./components/Board";
import { Version } from "./components/Version";
import { midpointFromOrder } from "./puzzle/coord";
import { EXPECTED_ANSWER, EXPECTED_MIDPOINT, PUZZLE } from "./puzzle/instance";
import type { Coord } from "./puzzle/types";
import { solvePuzzleLoop } from "./sat/solve";

type Phase = "idle" | "solving" | "solved" | "error";

export default function App() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [order, setOrder] = useState<Coord[] | null>(null);
  const [mid, setMid] = useState<Coord | null>(null);
  const [message, setMessage] = useState<string>("");

  const onSolve = useCallback(async () => {
    setPhase("solving");
    setMessage("");
    try {
      const result = await solvePuzzleLoop();
      if (result.status === "sat") {
        const m = midpointFromOrder(result.order, PUZZLE.train);
        setOrder(result.order);
        setMid(m);
        setPhase("solved");
        const ans = m[0] * 10 + m[1];
        setMessage(
          `Halfway around from the train: (${m[0]}, ${m[1]}) → answer ${ans}`
        );
      } else if (result.status === "unsat") {
        setPhase("error");
        setMessage("UNSAT — check puzzle instance / encoding.");
      } else {
        setPhase("error");
        setMessage(result.message);
      }
    } catch (e) {
      setPhase("error");
      setMessage(String(e));
    }
  }, []);

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 480,
        margin: "0 auto",
        padding: "1rem",
      }}
    >
      <h1 style={{ fontSize: "1.25rem" }}>GCHQ 2026 — train loop</h1>
      <p style={{ fontSize: "0.9rem", color: "#444" }}>
        One loop, corner-count clues, train at (6,7). Solve uses{" "}
        <code>cadical-wasm</code> on the main thread.
      </p>
      <button
        type="button"
        onClick={onSolve}
        disabled={phase === "solving"}
        style={{
          padding: "0.5rem 1rem",
          fontSize: "1rem",
          marginBottom: "1rem",
        }}
      >
        {phase === "solving" ? "Solving…" : "Solve"}
      </button>
      <Board order={order} highlight={mid} />
      <div
        style={{
          marginTop: "1rem",
          minHeight: "3.25rem",
        }}
      >
        <p
          role="status"
          aria-live="polite"
          style={{
            margin: 0,
            fontSize: "0.95rem",
            fontWeight: phase === "solved" ? "bold" : "normal",
            color: phase === "error" ? "#a00" : "#111",
          }}
        >
          {phase === "solving" ? "Solving…" : message}
          {phase === "solved" &&
            mid &&
            mid[0] === EXPECTED_MIDPOINT[0] &&
            mid[1] === EXPECTED_MIDPOINT[1] && (
              <span style={{ color: "green", fontWeight: "bold" }}>
                {" "}
                (expected {EXPECTED_ANSWER})
              </span>
            )}
        </p>
      </div>
      <Version />
    </main>
  );
}
