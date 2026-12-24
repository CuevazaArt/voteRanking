// Nota (memo) del voto: debe coincidir con indexer/voteranking_indexer/memo.py.
// Nombra solo el tema (t) y el candidato (c), no la galaxia: así un tema puede
// cambiar de lugar sin tocar un voto. Con "a":"m" pide mover el voto gratis.
export const MEMO_TYPE = "voteRanking/v2";

const toHex = (s: string) =>
  Array.from(new TextEncoder().encode(s))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

export function buildVoteMemo(category: string, candidate: string, move = false) {
  const data = JSON.stringify(move ? { t: category, c: candidate, a: "m" } : { t: category, c: candidate });
  return { Memo: { MemoType: toHex(MEMO_TYPE), MemoData: toHex(data) } };
}
