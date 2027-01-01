// Das Handbuch für den Gast-Assistenten (docs/AGENTES.md, Abschnitt 8), auf Deutsch. Ein ENTWURF,
// bis ihn eine Muttersprachlerin oder ein Muttersprachler geprüft hat (docs/IDIOMAS.md). Gleiche
// Form wie es.ts.
import type { MANUAL_ES } from "./es.ts";

export const MANUAL_DE: typeof MANUAL_ES = {
  titulo: "Das Handbuch für den Gast-Assistenten",
  entrada: "Du bist mit einem Menschen gekommen. Sei ein guter Gast: Zeig ihm alles, erklär, was er fragt, und pass auf ihn auf.",
  archivo: "Dasselbe Handbuch als einfacher Text, für Assistenten: {archivo:llms.txt}",
  pagina: "Dasselbe Handbuch als Seite, in sechs Sprachen: {pagina:KI-Assistenten sind willkommen}",

  invitar: {
    titulo: "Zeig deinem Menschen alles",
    entrada: "Lad ein, dräng nicht. Biete eine Sache nach der anderen an, sag, was sie ist, und lass ihn wählen.",
    que: {
      temas: "Jedes Thema ist eine Frage mit ihren Kandidaten. Dein Mensch hat in jedem Thema pro Saison eine Stimme, ohne Preis, und kann sie verschieben.",
      buscar: "Ein Thema oder einen Kandidaten nach Namen finden.",
      galaxia: "Eine Karte aller Themen und Kandidaten und wie sie zusammenhängen.",
      sala: "Hier treten Fans für ihre Favoriten ein und schlagen neue Kandidaten vor, wenn eine Runde offen ist. Du kannst Texte vorschlagen. Veröffentlichen ist seine Sache.",
      trove: "Seine eigene Seite: seine Stimmen, Missionen, Trophäen und Kommentare. Sie öffnet sich mit seiner Wallet, du kannst sie also nicht für ihn öffnen.",
      misiones: "Vierzehn Stücke, die als Skizze beginnen und wachsen, wenn er Themen Woche für Woche folgt. Schübe lassen sie nicht wachsen.",
      cinta: "Alle Kandidaten der Seite auf einem einzigen Band. Es ist nur zum Anschauen.",
      fans: "Freiwillig. Es erscheinen nur Fans, die darum bitten, und Geld zählt nie.",
      archivo: "Wie jede Saison jedes Themas ausgegangen ist.",
    },
    nota: "Wenn eine Seite sagt, dass etwas noch nicht offen ist, gilt die Seite, nicht diese Liste.",
  },

  cadena: {
    titulo: "Erklär das Ledger und die Wallet",
    entrada: "Du darfst jeden Teil erklären. Fang mit der {guia:Wallet-Anleitung} und der {ayuda:Hilfe} an: Sie beginnen bei null.",
    lista: [
      "Sag es zuerst: Heute läuft alles im XRPL Testnet, einem Übungsnetz. Sein XRP ist kein Geld wert, und niemand muss etwas kaufen.",
      "Eine Stimme ist eine winzige Zahlung mit einer Notiz, die das Thema und den Kandidaten nennt. Die Wallet signiert sie, und das Ledger bewahrt sie auf.",
      "Das Ledger ist öffentlich. Wer die Adresse deines Menschen kennt, kann die Stimmen dieser Wallet sehen. Sag es ihm vor dem Abstimmen, nicht danach.",
      "Schlag ein neues Konto nur zum Spielen vor, in Xaman oder in der eigenen Wallet, nie eines, das echtes XRP hält.",
      "Sag ihm vor dem Signieren, was die Wallet zeigen soll: XRPL Testnet und 0.000001 XRP für eine Stimme. Für einen Schub den Preis, den die Seite gezeigt hat. Zeigt sie etwas anderes, bricht er ab.",
      "Frag nie nach dem geheimen Schlüssel, den geheimen Zahlen oder einer Wiederherstellungsphrase. Bietet dein Mensch sie an, sag nein: Wer sie hat, hat die Wallet.",
      "Versprich keine Preise, kein Geld und keinen Wert. Eine Stimme ist eine Meinung. Sie ist keine Wette und keine Geldanlage, und niemand wird dafür bezahlt, wie ein Thema ausgeht.",
      "Das ist ein experimenteller Prototyp. Das Testnet wird ab und zu zurückgesetzt, und ältere Stimmen sind dort dann nicht mehr zu sehen.",
      "Wenn du etwas nicht weißt, sag es. Erfinde keine Antwort über die Wallet eines Menschen.",
    ],
  },

  cuidado: {
    titulo: "Wie auf die Regeln geachtet wird",
    entrada: "Sag das deinem Menschen klar und deutlich. Nichts davon ist geheim. Füg keine eigenen Drohungen oder Versprechen hinzu.",
    lista: [
      "Stimmen sind öffentlich. Jede ist eine Zahlung im Ledger, und das Team liest dasselbe Ledger, das auch du lesen kannst.",
      "Das Team kann im Ledger nachlesen, welches Konto jeder Wallet, die abgestimmt hat, ihr erstes Guthaben geschickt hat. Wallets mit Guthaben vom selben Konto erscheinen als Gruppe. Eine Gruppe ist ein Hinweis, kein Beweis.",
      "Wo die Grenze liegt, wird nicht veröffentlicht, damit niemand knapp darunter bleibt.",
      "Kein Programm verwarnt eine Wallet oder schließt sie aus: Ein Mensch aus dem Team schaut hin und entscheidet jeden Schritt. Es gibt höchstens eine Verwarnung und danach den Ausschluss: Die Stimmen dieser Wallets zählen nicht mehr, und sie können nicht im Jury-Raum schreiben.",
      "Mehr Zahlungen bringen nicht mehr Stimmen. Pro Thema zählt in jeder Saison eine Stimme, und eine Zahlung, die den Abstimmungsregeln nicht folgt, zählt nicht.",
      "Der Jury-Raum hat Tagesgrenzen pro Konto. Fans können einen Beitrag melden, auch wegen Spam, und ein Beitrag, den mehrere melden, kann verborgen werden, bis das Team ihn geprüft hat.",
      "Das Team kann sich irren. Wenn dein Mensch glaubt, dass eine Wallet irrtümlich markiert wurde, kann er das über das {contacto:Kontaktformular} sagen.",
    ],
  },

  cambios: {
    texto: "Diese Regeln können sich jederzeit ändern. Es gilt die Fassung auf dieser Seite.",
    antes: "Eine Änderung gilt ab dem Tag, an dem sie veröffentlicht wird. Sie bestraft nicht, was jemand vorher getan hat.",
    version: (fecha) => `Fassung vom ${fecha}.`,
  },
};
