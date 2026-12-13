import { useTheme } from "@mui/material/styles";

import {
  CELL_SIZE,
  CORNER_RAILS_D,
  CORNER_TIES_D,
  STRAIGHT_H_RAILS_D,
  STRAIGHT_H_TIES_D,
  STRAIGHT_V_RAILS_D,
  STRAIGHT_V_TIES_D,
  TRACK_STROKE,
} from "@app/puzzle/trackArt";

type GProps = { transform: string };

function TrackStroke({ d }: { d: string }) {
  const theme = useTheme();
  return (
    <path
      d={d}
      fill="none"
      stroke={theme.palette.grey[500]}
      strokeWidth={TRACK_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function CornerGlyph({ transform }: GProps) {
  return (
    <g transform={transform}>
      <TrackStroke d={CORNER_RAILS_D} />
      <TrackStroke d={CORNER_TIES_D} />
    </g>
  );
}

export function StraightGlyph({
  transform,
  axis,
}: GProps & { axis: "h" | "v" }) {
  const rails = axis === "v" ? STRAIGHT_V_RAILS_D : STRAIGHT_H_RAILS_D;
  const ties = axis === "v" ? STRAIGHT_V_TIES_D : STRAIGHT_H_TIES_D;
  return (
    <g transform={transform}>
      <TrackStroke d={rails} />
      <TrackStroke d={ties} />
    </g>
  );
}

export const TRACK_VIEW_CELL = CELL_SIZE;
