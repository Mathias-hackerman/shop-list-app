import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme, Theme } from '../styles/theme';

const STORAGE_KEY = '@shopping_list_dark_mode';

interface ThemeContextType {
  theme: Theme;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: lightTheme,
  isDarkMode: false,
  toggleDarkMode: () => {},
  setDarkMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  useEffect(() => {
    // Load persisted theme preference
    AsyncStorage.getItem(STORAGE_KEY).then((storedValue) => {
      if (storedValue !== null) {
        setIsDarkMode(storedValue === 'true');
      }
    });
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const nextValue = !prev;
      AsyncStorage.setItem(STORAGE_KEY, String(nextValue));
      return nextValue;
    });
  };

  const setDarkMode = (value: boolean) => {
    setIsDarkMode(value);
    AsyncStorage.setItem(STORAGE_KEY, String(value));
  };

  const currentTheme = isDarkMode ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider
      value={{
        theme: currentTheme,
        isDarkMode,
        toggleDarkMode,
        setDarkMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
