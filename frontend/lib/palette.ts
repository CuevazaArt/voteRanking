// Paleta colorida para comunidades y candidatos.
export const PALETTE = [
  "#ff4d6d", "#ffb703", "#06d6a0", "#118ab2", "#8338ec",
  "#fb5607", "#3a86ff", "#ff006e", "#8ac926", "#00bbf9",
];
export const colorFor = (key: string) => {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};
