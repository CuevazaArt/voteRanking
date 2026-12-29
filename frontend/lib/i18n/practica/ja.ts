// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_JA: typeof PRACTICA_ES = {
  boton: (n: string) => `${n}で練習する`,
  nota: "まずは投票を試せます。署名も費用もなく、票には数えられません。",
  antes: "まず試したい方は、{conectar:ウォレットを接続する}と練習の票を入れられます。費用はかからず、票には数えられません。",
  guardando: "保存しています…",
  titulo: "練習の票を保存しました",
  sello: "練習",
  quedo: (n: string) => `このテーマの練習の票は${n}に入っています。票には数えられず、順位も動きません。`,
  deVerdad: "本番の投票では、ここでXamanが署名を求め、票が台帳に書き込まれます。",
  votar: "本番の投票をする",
  aqui: "ここでの練習の票は{nombre}に入っています。票には数えられません。",
  quitar: "練習の票を取り消す",
  quitarPregunta: "このトピックの練習の票を取り消しますか？アカウントから消去されます。",
  trove: {
    titulo: "練習の票",
    que: "票には数えられません。見られるのは自分だけです。このウォレットを接続すれば、シーズンが終わるまでどの端末でも見られます。",
    quitarEn: (tema: string) => `「${tema}」の練習の票を取り消す`,
  },
};
