// Settings and the home screen icon (docs/EN_EL_CELULAR.md), in US English. Same shape as es.ts.
import type { AJUSTES_ES } from "./es.ts";

export const AJUSTES_EN: typeof AJUSTES_ES = {
  abrir: "Settings",
  titulo: "Settings",
  icono: {
    titulo: "voteRanking on your home screen",
    que: "Keep its icon next to your apps and open it with one tap. It's the same site, in its own window.",
    boton: "Add the icon",
    puesta: "Done. Look for the voteRanking icon on your home screen.",
    cancelada: "No problem. It's here whenever you want it.",
    yaPuesta: "You're already using voteRanking from its icon.",
    iphone: {
      titulo: "On iPhone and iPad, it takes two steps",
      compartir: "Tap Share. In Safari it may be inside the three-dot menu.",
      agregar: "Choose “Add to Home Screen”.",
      nota: "The icon opens voteRanking in its own window. The first time, connect your wallet there again.",
    },
    menu: "Open your browser's menu and choose “Add to Home screen” or “Install app”.",
    otroAparato: "This one is for your phone: open voteRanking there and tap the gear.",
  },
  sonido: "The music and the party's sound effects.",
  volumen: { titulo: "Low volume", que: "The music, the party and the taps play softer." },
  toques: { titulo: "Tap sounds", que: "A short marimba note on buttons and links.", primero: "Turn the sound on first." },
  letrero: {
    nombre: "Theater sound", espera: "Tap to hear it", suena: "The music is on", bajar: "Softer", apagar: "Turn off",
    bajo: "Playing softer now. Change it in Settings.",
    apagado: "Sound off. Turn it on with the speaker up top.",
  },
  animaciones: "Everything that moves. Off, the site stays still.",
  cuenta: {
    titulo: "Your account",
    que: "Your nickname, your photo, your privacy, and your wallet.",
    abrir: "Open my account",
  },
  guardar: {
    boton: "Save and close",
    nota: "Your choices are kept on this device.",
    dicho: "Settings saved.",
  },
  invitacion: {
    titulo: "Want voteRanking on your home screen?",
    que: "Come back and vote with one tap. You'll also find this in Settings, the gear up top.",
    no: "Not now",
  },
};
