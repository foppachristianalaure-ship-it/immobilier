import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type ThemeName = 'sombre' | 'clair';

interface ThemeContextValue {
  theme: ThemeName;
  toggleTheme: () => void;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<ThemeName>('sombre');

  // Lecture de la préférence sauvegardée au premier rendu. C'est une simple
  // préférence d'affichage (pas une donnée métier), donc le localStorage
  // reste tout à fait légitime ici — ça n'a rien à voir avec les contrats/
  // biens qu'on a migrés vers la base de données.
  useEffect(() => {
    const sauvegarde = localStorage.getItem('hom_theme');
    if (sauvegarde === 'clair' || sauvegarde === 'sombre') {
      setThemeState(sauvegarde);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('hom_theme', theme);
    document.documentElement.setAttribute('data-hom-theme', theme);
  }, [theme]);

  const toggleTheme = () => setThemeState(prev => (prev === 'sombre' ? 'clair' : 'sombre'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: setThemeState }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme doit être utilisé à l'intérieur de <ThemeProvider>");
  return ctx;
};
