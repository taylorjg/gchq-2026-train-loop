import { useTheme } from "@mui/material/styles";
import { useMemo, useState } from "react";

import { puzzleToSvg, SVG_VIEW_BOX, svgCellRect } from "@app/puzzle/coord";
import { CELL_SIZE, segmentsFromOrder } from "@app/puzzle/loopGeometry";
import { PUZZLE } from "@app/puzzle/instance";
import {
  cellGlyphTransform,
  cornerTransformFromFlow,
  fixedCornerTransform,
} from "@app/puzzle/trackArt";
import { idleTrainPose } from "@app/puzzle/trainPath";
import { coordKey, type Coord } from "@app/puzzle/types";

import { AnimatedTrain } from "./AnimatedTrain";
import { CornerGlyph, StraightGlyph } from "./TrackGlyphs";
import { TrainMarker } from "./TrainMarker";

const CELL = CELL_SIZE;

type Props = {
  order: Coord[] | null;
  highlight?: Coord | null;
  trainRideActive?: boolean;
  onTrainRideComplete?: () => void;
};

export function Board({
  order,
  highlight,
  trainRideActive = false,
  onTrainRideComplete,
}: Props) {
  const theme = useTheme();
  const orderKey = useMemo(
    () => (order ? order.map((c) => coordKey(c)).join("|") : ""),
    [order]
  );
  const idlePose = useMemo(
    () => (order ? idleTrainPose(order, PUZZLE.train) : null),
    [order]
  );
  const [angleAfterRide, setAngleAfterRide] = useState<Record<string, number>>(
    {}
  );
  const trainAngleDeg =
    orderKey && idlePose ? (angleAfterRide[orderKey] ?? idlePose.angleDeg) : 0;
  const [trackBlend, setTrackBlend] = useState(0);
  const trainAnchor = puzzleToSvg(PUZZLE.train[0], PUZZLE.train[1]);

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

      {order ? (
        <>
          <TrainMarker
            x={trainAnchor.x}
            y={trainAnchor.y}
            angleDeg={trainAngleDeg}
            opacity={trainRideActive ? 1 - trackBlend : 1}
          />
          {trainRideActive ? (
            <AnimatedTrain
              key={order.map((c) => coordKey(c)).join("|")}
              order={order}
              active
              initialAngleDeg={trainAngleDeg}
              trackBlend={trackBlend}
              onBlendChange={setTrackBlend}
              onLoopComplete={(pose) => {
                setTrackBlend(0);
                setAngleAfterRide((prev) => ({
                  ...prev,
                  [orderKey]: pose.angleDeg,
                }));
                onTrainRideComplete?.();
              }}
            />
          ) : null}
        </>
      ) : (
        <TrainMarker x={trainAnchor.x} y={trainAnchor.y} angleDeg={0} />
      )}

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
