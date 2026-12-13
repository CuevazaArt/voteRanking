// Memo de voto, formato v0 (debe coincidir con indexer/voteranking_indexer/memo.py).
export const MEMO_TYPE = "voteRanking/v0";

const toHex = (s: string) =>
  Array.from(new TextEncoder().encode(s))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

export function buildVoteMemo(community: string, ranking: string, candidate: string) {
  const data = JSON.stringify({ c: community, r: ranking, k: candidate });
  return { Memo: { MemoType: toHex(MEMO_TYPE), MemoData: toHex(data) } };
}
