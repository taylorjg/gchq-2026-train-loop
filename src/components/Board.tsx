import { puzzleToSvg, SVG_VIEW_BOX, svgCellRect } from "../puzzle/coord";
import {
  CELL_SIZE,
  centrelinePath,
  CORNER_D,
  fixedCornerSvgTransform,
} from "../puzzle/loopGeometry";
import { PUZZLE } from "../puzzle/instance";
import type { Coord } from "../puzzle/types";

const CELL = CELL_SIZE;

type Props = {
  order: Coord[] | null;
  highlight?: Coord | null;
};

function FixedCorner({ col, row }: { col: number; row: number }) {
  return (
    <g transform={fixedCornerSvgTransform(col, row)}>
      <path
        d={CORNER_D}
        fill="none"
        stroke="#1a1a1a"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );
}

export function Board({ order, highlight }: Props) {
  const loopPath = order ? centrelinePath(order) : null;

  return (
    <svg
      viewBox={SVG_VIEW_BOX}
      width="100%"
      style={{ maxWidth: 420, background: "#faf8f5" }}
    >
      <defs>
        <symbol id="corner-tile" viewBox={`0 0 ${CELL} ${CELL}`}>
          <path
            d={CORNER_D}
            fill="none"
            stroke="#222"
            strokeWidth={5}
            strokeLinecap="round"
          />
        </symbol>
      </defs>

      {/* Clue labels */}
      {Object.entries(PUZZLE.colCornerTotals).map(([col, n]) => {
        const c = Number(col);
        const { x, y } = puzzleToSvg(c, 7);
        return (
          <text
            key={`col-${c}`}
            x={x}
            y={y - CELL / 2 - 6}
            textAnchor="middle"
            fontSize={14}
            fontWeight="bold"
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
            x={x - CELL / 2 - 10}
            y={y + 5}
            textAnchor="end"
            fontSize={14}
            fontWeight="bold"
          >
            {n}
          </text>
        );
      })}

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
              fill={blocked ? "#ddd" : "#fff"}
              stroke="#bbb"
              strokeWidth={1}
            />
          );
        });
      })}

      {/* Fixed corner glyphs (starting grid only — avoid double-draw with solved loop) */}
      {!loopPath && (
        <>
          <FixedCorner col={1} row={7} />
          <FixedCorner col={7} row={7} />
          <FixedCorner col={1} row={1} />
          <FixedCorner col={7} row={1} />
        </>
      )}

      {/* Solved loop: one closed path through cell centres (round joins ≈ bends) */}
      {loopPath && (
        <path
          d={loopPath}
          fill="none"
          stroke="#1a1a1a"
          strokeWidth={6}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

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

      {/* Train */}
      {(() => {
        const { x, y } = puzzleToSvg(PUZZLE.train[0], PUZZLE.train[1]);
        return (
          <text
            x={x}
            y={y + 6}
            textAnchor="middle"
            fontSize={22}
            aria-label="Train"
          >
            🚂
          </text>
        );
      })()}

      {/* Midpoint */}
      {highlight && (
        <>
          {(() => {
            const { x, y } = puzzleToSvg(highlight[0], highlight[1]);
            return (
              <circle
                cx={x}
                cy={y}
                r={14}
                fill="none"
                stroke="#c00"
                strokeWidth={3}
              />
            );
          })()}
        </>
      )}
    </svg>
  );
}
