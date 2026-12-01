import { defaultTheme } from "@univerjs/presets";

/** Studio's sage accent and warm neutrals, applied through Univer's supported theme contract. */
export const studioSpreadsheetTheme = {
  ...defaultTheme,
  primary: {
    50: "#f5f6ef",
    100: "#e9ecde",
    200: "#d6dcc2",
    300: "#bdc6a3",
    400: "#a5b17f",
    500: "#87965e",
    600: "#697747",
    700: "#515e37",
    800: "#404b2e",
    900: "#303923",
  },
  gray: {
    ...defaultTheme.gray,
    0: "#ffffff",
    50: "#faf9f6",
    100: "#f2f1ec",
    200: "#e4e2da",
    300: "#cbc9c0",
    700: "#353731",
    800: "#22241f",
    900: "#191b17",
    1000: "#10120e",
  },
};
