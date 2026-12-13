import { Box, Button, Container, Typography } from "@mui/material";
import { useCallback, useState } from "react";

import { Board } from "@app/components/Board";
import { Version } from "@app/components/Version";
import { midpointFromOrder } from "@app/puzzle/coord";
import { PUZZLE } from "@app/puzzle/instance";
import type { Coord } from "@app/puzzle/types";
import { solvePuzzleLoop } from "@app/sat/solve";

type Phase = "idle" | "solving" | "solved" | "error";

export default function App() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [order, setOrder] = useState<Coord[] | null>(null);
  const [mid, setMid] = useState<Coord | null>(null);
  const [message, setMessage] = useState<string>("");
  const [trainRide, setTrainRide] = useState(false);

  const onSolve = useCallback(async () => {
    setPhase("solving");
    setMessage("");
    setTrainRide(false);
    try {
      const result = await solvePuzzleLoop();
      if (result.status === "sat") {
        const m = midpointFromOrder(result.order, PUZZLE.train);
        setOrder(result.order);
        setMid(m);
        setPhase("solved");
        setMessage(`Halfway around from the train: (${m[0]}, ${m[1]})`);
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
          in the browser (~sub-second for this puzzle).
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
          <Board
            order={order}
            highlight={mid}
            trainRideActive={trainRide}
            onTrainRideComplete={() => setTrainRide(false)}
          />
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <Button
              size="small"
              variant="contained"
              onClick={onSolve}
              disabled={phase === "solving" || trainRide}
            >
              {phase === "solving" ? "Solving…" : "Solve"}
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!order || trainRide}
              onClick={() => setTrainRide(true)}
            >
              Ride
            </Button>
          </Box>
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
            </Typography>
          </Box>
        </Box>
      </Container>
      <Version />
    </>
  );
}
