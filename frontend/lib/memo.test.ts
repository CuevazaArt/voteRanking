import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEMO_TYPE, buildVoteMemo } from "./memo.ts";

const deHex = (h: string) => Buffer.from(h, "hex").toString("utf8");

test("la nota del voto nombra solo el tema y el candidato", () => {
  const { Memo } = buildVoteMemo("most-fascinating-planet", "saturn");
  assert.equal(deHex(Memo.MemoType), "voteRanking/v2");
  assert.equal(deHex(Memo.MemoData), '{"t":"most-fascinating-planet","c":"saturn"}');
  assert.equal(deHex(buildVoteMemo("most-fascinating-planet", "saturn", true).Memo.MemoData),
    '{"t":"most-fascinating-planet","c":"saturn","a":"m"}');
});

test("la web y el lector usan la misma versión de la nota", () => {
  const lector = readFileSync(new URL("../../indexer/voteranking_indexer/memo.py", import.meta.url), "utf8");
  assert.equal(lector.match(/^MEMO_TYPE = "([^"]+)"/m)?.[1], MEMO_TYPE);
});
