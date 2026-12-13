import { createTheme, responsiveFontSizes } from "@mui/material/styles";

export const darkTheme = responsiveFontSizes(
  createTheme({
    palette: {
      mode: "dark",
    },
  })
);
