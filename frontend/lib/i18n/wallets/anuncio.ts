// El anuncio de que se puede votar con más wallets (components/AnuncioDeWallets.tsx), en los seis idiomas.
// Va aparte de los diccionarios del sitio: solo se descarga cuando hay alguna abierta a todos. Ninguna frase
// nombra otra que no sea Xaman: los nombres los pone la lista que dice el servidor (docs/OTHER_WALLETS.md).
//
// Lo que no debe decir: que las extensiones sirven en el celular, ni que una en mantenimiento esté caída.
// Lo detenido es nuestra conexión con ella.
import type { Idioma } from "../idiomas.ts";

const ES = {
  portada: {
    etiqueta: "Nuevo",
    titulo: "Vota con la wallet que ya usas",
    texto: "En una computadora, elige la que quieras. En tu celular, vota con Xaman.",
    /** Debajo del nombre de cada una. */
    donde: { ambas: "Celular y computadora", computadora: "Computadora" },
    /** Para quien no tiene ninguna. */
    guia: "¿Nunca has usado una? Empieza aquí",
  },
  guia: {
    titulo: "¿Ya usas otra wallet de XRPL?",
    texto: "Desde una computadora también puedes votar con estas. Toca {b:Conectar wallet} y elige la tuya. Usa una cuenta en la Testnet, solo para jugar, nunca una donde tengas XRP de verdad.",
  },
  pie: {
    /** En {nombre} va el nombre de la wallet. */
    frase: "También con {nombre}",
    computadora: "Desde una computadora, en la Testnet",
  },
  mantenimiento: "En mantenimiento",
  prueba: "Todo pasa en la Testnet de XRPL, con dinero de prueba.",
};
export type TextosDelAnuncio = typeof ES;

const EN: TextosDelAnuncio = {
  portada: {
    etiqueta: "New",
    titulo: "Vote with the wallet you already use",
    texto: "On a computer, pick any of these. On your phone, vote with Xaman.",
    donde: { ambas: "Phone and computer", computadora: "Computer" },
    guia: "Never used one? Start here",
  },
  guia: {
    titulo: "Already use another XRPL wallet?",
    texto: "From a computer, you can vote with these, too. Tap {b:Connect wallet} and pick yours. Use an account on the Testnet, just for playing, never one that holds real XRP.",
  },
  pie: { frase: "Also with {nombre}", computadora: "From a computer, on the Testnet" },
  mantenimiento: "Under maintenance",
  prueba: "Everything happens on the XRPL Testnet, with test money.",
};

const JA: TextosDelAnuncio = {
  portada: {
    etiqueta: "新着",
    titulo: "いつものウォレットで投票できます",
    texto: "パソコンでは、この中から好きなものを選べます。スマホでは、Xamanで投票してください。",
    donde: { ambas: "スマホとパソコン", computadora: "パソコン" },
    guia: "はじめての方はこちらから",
  },
  guia: {
    titulo: "ほかのXRPLウォレットをお使いですか？",
    texto: "パソコンからは、次のウォレットでも投票できます。{b:ウォレットを接続する}をタップして、お使いのものを選んでください。Testnetにある遊び専用のアカウントを使い、本物のXRPが入ったアカウントは使わないでください。",
  },
  pie: { frase: "{nombre}でも署名できます", computadora: "パソコンから、Testnetで" },
  mantenimiento: "メンテナンス中",
  prueba: "すべてXRPLのTestnetで行われ、使うのはテスト用のお金です。",
};

const KO: TextosDelAnuncio = {
  portada: {
    etiqueta: "새 소식",
    titulo: "쓰던 지갑 그대로 투표하세요",
    texto: "컴퓨터에서는 이 중에서 원하는 지갑을 고르세요. 휴대폰에서는 Xaman으로 투표하세요.",
    donde: { ambas: "휴대폰과 컴퓨터", computadora: "컴퓨터" },
    guia: "지갑이 처음이라면 여기서 시작하세요",
  },
  guia: {
    titulo: "이미 다른 XRPL 지갑을 쓰고 있나요?",
    texto: "컴퓨터에서는 이 지갑들로도 투표할 수 있어요. {b:지갑 연결하기}를 누르고 쓰는 지갑을 고르세요. Testnet에 있는 놀이 전용 계정을 쓰고, 진짜 XRP가 든 계정은 절대 쓰지 마세요.",
  },
  pie: { frase: "{nombre}(으)로도 서명할 수 있어요", computadora: "컴퓨터에서, Testnet으로" },
  mantenimiento: "점검 중",
  prueba: "모든 일은 XRPL Testnet에서 테스트용 돈으로 이루어져요.",
};

const PT: TextosDelAnuncio = {
  portada: {
    etiqueta: "Novo",
    titulo: "Vote com a carteira que você já usa",
    texto: "No computador, escolha a que quiser. No celular, vote com o Xaman.",
    donde: { ambas: "Celular e computador", computadora: "Computador" },
    guia: "Nunca usou uma? Comece aqui",
  },
  guia: {
    titulo: "Já usa outra carteira da XRPL?",
    texto: "No computador, você também pode votar com estas. Toque em {b:Conectar carteira} e escolha a sua. Use uma conta na Testnet, só para brincar, nunca uma que tenha XRP de verdade.",
  },
  pie: { frase: "Também com {nombre}", computadora: "No computador, na Testnet" },
  mantenimiento: "Em manutenção",
  prueba: "Tudo acontece na Testnet da XRPL, com dinheiro de teste.",
};

const DE: TextosDelAnuncio = {
  portada: {
    etiqueta: "Neu",
    titulo: "Stimme mit der Wallet ab, die du schon nutzt",
    texto: "Am Computer nimmst du, welche du willst. Auf dem Handy stimmst du mit Xaman ab.",
    donde: { ambas: "Handy und Computer", computadora: "Computer" },
    guia: "Noch nie eine benutzt? Fang hier an",
  },
  guia: {
    titulo: "Nutzt du schon eine andere XRPL-Wallet?",
    texto: "Am Computer kannst du auch mit diesen abstimmen. Tippe auf {b:Wallet verbinden} und wähle deine aus. Nimm ein Konto im Testnet, nur zum Spielen, nie eins mit echten XRP.",
  },
  pie: { frase: "Auch mit {nombre}", computadora: "Am Computer, im Testnet" },
  mantenimiento: "In Wartung",
  prueba: "Alles läuft im XRPL Testnet, mit Testgeld.",
};

export const ANUNCIO: Record<Idioma, TextosDelAnuncio> = { en: EN, es: ES, ja: JA, ko: KO, pt: PT, de: DE };
