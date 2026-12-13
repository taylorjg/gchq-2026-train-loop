import { Box, Button, Container, Typography } from "@mui/material";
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

  const matchesExpected =
    phase === "solved" &&
    mid &&
    mid[0] === EXPECTED_MIDPOINT[0] &&
    mid[1] === EXPECTED_MIDPOINT[1];

  return (
    <>
      <Container maxWidth="sm" sx={{ py: 2 }}>
        <Typography variant="h5" component="h1" gutterBottom>
          GCHQ 2026 — Train Loop
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          One loop, corner-count clues, train at (6,7). Solve uses{" "}
          <Box component="code" sx={{ fontFamily: "monospace" }}>
            cadical-wasm
          </Box>{" "}
          on the main thread.
        </Typography>
        <Box
          sx={{
            maxWidth: 420,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            gap: 2,
          }}
        >
          <Board order={order} highlight={mid} />
          <Button
            variant="contained"
            onClick={onSolve}
            disabled={phase === "solving"}
            sx={{ alignSelf: "center" }}
          >
            {phase === "solving" ? "Solving…" : "Solve"}
          </Button>
          <Box sx={{ minHeight: "3.25rem" }}>
            <Typography
              component="p"
              role="status"
              aria-live="polite"
              variant="body2"
              color={phase === "error" ? "error" : "text.primary"}
              sx={{
                m: 0,
                fontWeight: phase === "solved" ? "bold" : "regular",
              }}
            >
              {phase === "solving" ? "Solving…" : message}
              {matchesExpected && (
                <Box
                  component="span"
                  sx={{ color: "success.main", fontWeight: "bold" }}
                >
                  {" "}
                  (expected {EXPECTED_ANSWER})
                </Box>
              )}
            </Typography>
          </Box>
        </Box>
      </Container>
      <Version />
    </>
  );
}
