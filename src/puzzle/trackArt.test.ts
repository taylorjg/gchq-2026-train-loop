import { describe, expect, it } from "vitest";
import { CELL_SIZE, cornerEdgePair, RAIL_OFF } from "./trackArt";

describe("trackArt gauge", () => {
  it("corner radii match straight rail x/y positions", () => {
    const cx = CELL_SIZE / 2;
    expect(cx - RAIL_OFF).toBe(21);
    expect(cx + RAIL_OFF).toBe(27);
  });
});

describe("cornerEdgePair", () => {
  it("maps flow to connected cell edges", () => {
    expect(cornerEdgePair("N", "E")).toBe("ES");
    expect(cornerEdgePair("W", "N")).toBe("EN");
    expect(cornerEdgePair("S", "W")).toBe("NW");
    expect(cornerEdgePair("E", "S")).toBe("SW");
  });
});
