// Memo de voto (debe coincidir con indexer/voteranking_indexer/memo.py).
// v0: un voto normal. v1 con "a":"m": pide mover el voto gratis a este candidato.
export const MEMO_TYPE = "voteRanking/v0";
export const MEMO_TYPE_V1 = "voteRanking/v1";

const toHex = (s: string) =>
  Array.from(new TextEncoder().encode(s))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

export function buildVoteMemo(community: string, ranking: string, candidate: string, move = false) {
  const data = JSON.stringify(
    move ? { c: community, r: ranking, k: candidate, a: "m" } : { c: community, r: ranking, k: candidate },
  );
  return { Memo: { MemoType: toHex(move ? MEMO_TYPE_V1 : MEMO_TYPE), MemoData: toHex(data) } };
}
