// Practice votes tied to the wallet (docs/PRACTICA.md). Same shape as es.ts.
import type { PRACTICA_ES } from "./es.ts";

export const PRACTICA_KO: typeof PRACTICA_ES = {
  boton: (n: string) => `${n}(으)로 연습하기`,
  nota: "먼저 투표를 연습해 보세요. 서명도 비용도 없고, 집계되지 않아요.",
  antes: "먼저 연습해 보고 싶나요? {conectar:지갑을 연결하면} 연습 투표를 할 수 있어요. 비용이 없고 집계되지 않아요.",
  guardando: "저장하는 중…",
  titulo: "연습 표를 저장했어요",
  sello: "연습",
  quedo: (n: string) => `이 주제의 내 연습 표는 ${n}에게 있어요. 집계되지 않고 순위도 바뀌지 않아요.`,
  deVerdad: "실제로 투표할 때는 여기서 Xaman이 서명을 요청하고, 표가 원장에 기록돼요.",
  votar: "실제로 투표하기",
  aqui: "여기서 내 연습 표는 {nombre}에게 있어요. 집계되지 않아요.",
  quitar: "내 연습 표 지우기",
  quitarPregunta: "이 주제의 연습 표를 지울까요? 계정에서 지워져요.",
  trove: {
    titulo: "연습 표",
    que: "집계되지 않아요. 나만 볼 수 있고, 이 지갑을 연결한 모든 기기에서 시즌이 끝날 때까지 보여요.",
    quitarEn: (tema: string) => `내 연습 표 지우기: ${tema}`,
  },
};
