import { Typography } from "@mui/material";

import packageJson from "../../package.json";

export function Version() {
  return (
    <Typography
      component="h2"
      variant="caption"
      color="text.secondary"
      aria-label="Application version"
      sx={{
        position: "fixed",
        right: 0,
        bottom: 0,
        p: 1,
        fontStyle: "italic",
        fontSize: "0.7rem",
      }}
    >
      {packageJson.version}
    </Typography>
  );
}
