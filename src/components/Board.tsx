import { useTheme } from "@mui/material/styles";

import { puzzleToSvg, SVG_VIEW_BOX, svgCellRect } from "@app/puzzle/coord";
import { CELL_SIZE, segmentsFromOrder } from "@app/puzzle/loopGeometry";
import { PUZZLE } from "@app/puzzle/instance";
import {
  cellGlyphTransform,
  cornerTransformFromFlow,
  fixedCornerTransform,
} from "@app/puzzle/trackArt";
import type { Coord } from "@app/puzzle/types";
import { CornerGlyph, StraightGlyph } from "./TrackGlyphs";

const CELL = CELL_SIZE;
/** Locomotive icon — most of the cell but clear of rails and grid lines */
const TRAIN_FONT_SIZE = Math.floor(CELL_SIZE * 0.72);
/** Negative = up in SVG; sits on horizontal rail at row 7 */
const TRAIN_DY = -4;

type Props = {
  order: Coord[] | null;
  highlight?: Coord | null;
};

export function Board({ order, highlight }: Props) {
  const theme = useTheme();
  const segments = order ? segmentsFromOrder(order) : [];
  const svgBg = theme.palette.background.paper;
  const cellFill = theme.palette.grey[900];
  const blockedFill = theme.palette.grey[800];
  const gridStroke = theme.palette.divider;
  const labelFill = theme.palette.text.primary;
  const midpointStroke = theme.palette.error.main;

  return (
    <svg
      viewBox={SVG_VIEW_BOX}
      width="100%"
      style={{
        display: "block",
        maxWidth: 420,
        background: svgBg,
      }}
    >
      {/* Corner-count clues (outside grid; viewBox includes CLUE_MARGIN_*) */}
      <g aria-label="Corner-count clues">
        {Object.entries(PUZZLE.colCornerTotals).map(([col, n]) => {
          const c = Number(col);
          const { x, y } = puzzleToSvg(c, 7);
          return (
            <text
              key={`col-${c}`}
              x={x}
              y={y - CELL / 2 - 8}
              textAnchor="middle"
              dominantBaseline="auto"
              fontSize={15}
              fontWeight="bold"
              fill={labelFill}
            >
              {n}
            </text>
          );
        })}
        {Object.entries(PUZZLE.rowCornerTotals).map(([row, n]) => {
          const r = Number(row);
          const { x, y } = puzzleToSvg(1, r);
          return (
            <text
              key={`row-${r}`}
              x={x - CELL / 2 - 12}
              y={y}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={15}
              fontWeight="bold"
              fill={labelFill}
            >
              {n}
            </text>
          );
        })}
      </g>

      {/* Grid */}
      {Array.from({ length: 7 }, (_, ri) => {
        const row = 7 - ri;
        return Array.from({ length: 7 }, (_, ci) => {
          const col = ci + 1;
          const { x, y, w, h } = svgCellRect(col, row);
          const blocked =
            col === PUZZLE.blocked[0] && row === PUZZLE.blocked[1];
          return (
            <rect
              key={`${col},${row}`}
              x={x}
              y={y}
              width={w}
              height={h}
              fill={blocked ? blockedFill : cellFill}
              stroke={gridStroke}
              strokeWidth={1}
            />
          );
        });
      })}

      <g aria-label="Track">
        {segments.length === 0 &&
          (
            [
              [1, 7],
              [7, 7],
              [1, 1],
              [7, 1],
            ] as const
          ).map(([col, row]) => (
            <CornerGlyph
              key={`fixed-${col},${row}`}
              transform={fixedCornerTransform(col, row)}
            />
          ))}

        {segments.map((s, i) => {
          if (s.kind === "straight") {
            return (
              <StraightGlyph
                key={i}
                axis={s.axis}
                transform={cellGlyphTransform(s.col, s.row)}
              />
            );
          }
          return (
            <CornerGlyph
              key={i}
              transform={cellGlyphTransform(
                s.col,
                s.row,
                cornerTransformFromFlow(s.din, s.dout)
              )}
            />
          );
        })}
      </g>

      {/* Colin */}
      {(() => {
        const { x, y } = puzzleToSvg(PUZZLE.blocked[0], PUZZLE.blocked[1]);
        return (
          <text
            x={x}
            y={y + 6}
            textAnchor="middle"
            fontSize={28}
            aria-label="Colin"
          >
            🧍
          </text>
        );
      })()}

      {/* Train (emoji defaults left; flip to face east along the loop) */}
      {(() => {
        const { x, y } = puzzleToSvg(PUZZLE.train[0], PUZZLE.train[1]);
        return (
          <g
            transform={`translate(${x}, ${y + TRAIN_DY}) scale(-1, 1)`}
            aria-label="Train"
          >
            <text
              x={0}
              y={0}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={TRAIN_FONT_SIZE}
            >
              🚂
            </text>
          </g>
        );
      })()}

      {highlight &&
        (() => {
          const { x, y, w, h } = svgCellRect(highlight[0], highlight[1]);
          return (
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="none"
              stroke={midpointStroke}
              strokeWidth={3}
              pointerEvents="none"
              aria-label="Halfway point"
            />
          );
        })()}
    </svg>
  );
}
