import { CELL_SIZE } from "@app/puzzle/loopGeometry";

const TRAIN_FONT_SIZE = Math.floor(CELL_SIZE * 0.72);
/** Negative = up in SVG */
export const TRAIN_DY = -4;

type Props = {
  x: number;
  y: number;
  angleDeg: number;
  pulseScale?: number;
  opacity?: number;
};

export function TrainMarker({
  x,
  y,
  angleDeg,
  pulseScale = 1,
  opacity = 1,
}: Props) {
  return (
    <g
      opacity={opacity}
      transform={`translate(${x}, ${y + TRAIN_DY}) rotate(${angleDeg}) scale(${-pulseScale}, ${pulseScale})`}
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
}
