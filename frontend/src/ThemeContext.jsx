import { createContext, useContext, useState, useEffect } from "react";
import { THEMES } from "./theme";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeKey, setThemeKeyState] = useState(() =>
    localStorage.getItem("gymai-theme") || "green"
  );

  const setThemeKey = (key) => {
    localStorage.setItem("gymai-theme", key);
    setThemeKeyState(key);
  };

  const theme = THEMES[themeKey] || THEMES.green;

  return (
    <ThemeContext.Provider value={{ theme, themeKey, setThemeKey, THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
