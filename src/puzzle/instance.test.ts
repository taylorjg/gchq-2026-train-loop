import { describe, expect, it } from "vitest";
import {
  allTrackCoords,
  EXPECTED_ANSWER,
  EXPECTED_MIDPOINT,
  PUZZLE,
} from "./instance";

describe("PUZZLE instance", () => {
  it("has 48 track cells", () => {
    expect(allTrackCoords(PUZZLE)).toHaveLength(48);
  });

  it("matches excerpt clues", () => {
    expect(PUZZLE.rowCornerTotals).toEqual({ 7: 2, 4: 4, 3: 2, 1: 6 });
    expect(PUZZLE.colCornerTotals).toEqual({ 2: 6, 4: 0, 6: 6, 7: 2 });
  });

  it("expected answer from published midpoint", () => {
    expect(EXPECTED_MIDPOINT[0] * 10 + EXPECTED_MIDPOINT[1]).toBe(
      EXPECTED_ANSWER
    );
  });
});
