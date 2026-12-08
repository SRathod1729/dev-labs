export const themeStorageKey = 'dev-labs-theme';

export const initializeTheme = `
(() => {
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try {
    const saved = localStorage.getItem(${JSON.stringify(themeStorageKey)});
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch {}
  document.documentElement.dataset.colorMode = theme;
})();
`;
