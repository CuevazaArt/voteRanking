// 설정과 홈 화면 아이콘 (docs/EN_EL_CELULAR.md), 한국어. 초안: es.ts와 같은 모양.
import type { AJUSTES_ES } from "./es.ts";

export const AJUSTES_KO: typeof AJUSTES_ES = {
  abrir: "설정",
  titulo: "설정",
  icono: {
    titulo: "홈 화면의 voteRanking",
    que: "아이콘을 앱 옆에 두고 한 번의 탭으로 여세요. 같은 사이트가 자체 창에서 열립니다.",
    boton: "아이콘 추가",
    puesta: "완료했어요. 홈 화면에서 voteRanking 아이콘을 찾아보세요.",
    cancelada: "괜찮아요. 원할 때 여기서 다시 할 수 있어요.",
    yaPuesta: "이미 아이콘으로 voteRanking을 쓰고 있어요.",
    iphone: {
      titulo: "iPhone과 iPad에서는 두 단계예요",
      compartir: "공유를 탭하세요. Safari에서는 점 세 개 메뉴 안에 있을 수 있어요.",
      agregar: "‘홈 화면에 추가’를 선택하세요.",
      nota: "아이콘은 voteRanking을 자체 창에서 엽니다. 처음 한 번은 거기서 지갑을 다시 연결하세요.",
    },
    menu: "브라우저 메뉴를 열고 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택하세요.",
    otroAparato: "이 기능은 휴대폰용이에요. 휴대폰에서 voteRanking을 열고 톱니바퀴를 탭하세요.",
  },
  sonido: "파티의 음악과 효과음이에요.",
  volumen: { titulo: "작은 소리", que: "음악과 파티, 터치 소리가 더 작게 나요." },
  toques: { titulo: "터치 소리", que: "버튼과 링크를 누르면 마림바 소리가 짧게 나요.", primero: "먼저 소리를 켜 주세요." },
  letrero: {
    nombre: "극장 소리", espera: "탭하면 소리가 나요", suena: "음악이 나오고 있어요", bajar: "작게", apagar: "끄기",
    bajo: "소리를 줄였어요. 설정에서 바꿀 수 있어요.",
    apagado: "소리를 껐어요. 스피커 버튼으로 켤 수 있어요.",
  },
  animaciones: "움직이는 모든 것이에요. 끄면 사이트가 멈춰 있어요.",
  cuenta: {
    titulo: "내 계정",
    que: "닉네임, 사진, 개인정보 보호, 지갑.",
    abrir: "내 계정 열기",
  },
  guardar: {
    boton: "저장하고 닫기",
    nota: "선택한 내용은 이 기기에 저장돼요.",
    dicho: "설정을 저장했어요.",
  },
  invitacion: {
    titulo: "voteRanking을 홈 화면에 둘까요?",
    que: "다음에는 한 번의 탭으로 돌아와 투표하세요. 위쪽 톱니바퀴의 설정에서도 할 수 있어요.",
    no: "나중에",
  },
};
