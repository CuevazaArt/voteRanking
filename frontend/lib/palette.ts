// Paleta colorida para comunidades y candidatos.
export const PALETTE = [
  "#f75464", "#ffc66d", "#6aab73", "#6897bb", "#c77dbb",
  "#cc7832", "#56a8f5", "#cf8e6d", "#bbb529", "#2aacb8",
];
export const colorFor = (key: string) => {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};
