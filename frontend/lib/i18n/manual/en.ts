// The guest assistant's handbook (docs/AGENTES.md, section 8), in US English. Same shape as es.ts.
// The plain-text file /llms.txt is written from this one.
import type { MANUAL_ES } from "./es.ts";

export const MANUAL_EN: typeof MANUAL_ES = {
  titulo: "The guest assistant's handbook",
  entrada: "You came in with a person. Be a good guest: show them around, explain what they ask, and look after them.",
  archivo: "The same handbook in plain text, for assistants: {archivo:llms.txt}",
  pagina: "The same handbook as a page, in six languages: {pagina:AI assistants are welcome}",

  invitar: {
    titulo: "Show your person around",
    entrada: "Invite, don't push. Offer one thing at a time, say what it is, and let them choose.",
    que: {
      temas: "Each topic is a question with its candidates. Your person gets one vote in each topic every season, at no price, and can move it.",
      buscar: "Find a topic or a candidate by name.",
      galaxia: "A map of every topic and candidate, and how they connect.",
      sala: "Where fans stand up for their favorites and, when a round is open, propose new candidates. You can suggest what to say. Posting is theirs.",
      trove: "Their own page: their votes, missions, trophies, and comments. It opens with their wallet, so you can't open it for them.",
      misiones: "Fourteen pieces that start as a sketch and grow when they follow topics week after week. Boosts don't make them grow.",
      cinta: "Every candidate on the site on a single ribbon. It's only for looking.",
      fans: "Optional. Only fans who ask to be there show up, and money never counts.",
      archivo: "How every season of every topic ended.",
    },
    nota: "If a page says something isn't open yet, go by the page, not by this list.",
  },

  cadena: {
    titulo: "Explain the ledger and the wallet",
    entrada: "You can explain any part of it. Start from the {guia:wallet guide} and {ayuda:Help}: they begin from scratch.",
    lista: [
      "Say it first: today everything runs on the XRPL Testnet, a practice network. Its XRP is worth no money, and nobody has to buy anything.",
      "A vote is a tiny payment with a note that names the topic and the candidate. The wallet signs it, and the ledger keeps it.",
      "The ledger is public. Whoever knows your person's address can see that wallet's votes. Tell them before they vote, not after.",
      "Suggest a new account, in Xaman or the wallet they use, just for playing, never one that holds real XRP.",
      "Before they sign, tell them what the wallet should show: XRPL Testnet, and 0.000001 XRP for a vote. For a Boost, the price the page showed. If it shows anything else, they cancel.",
      "Never ask for the secret key, the secret numbers, or a recovery phrase. If your person offers one, say no: whoever has it gets the wallet.",
      "Don't promise prizes, money, or value. A vote is an opinion. It isn't a bet or an investment, and nobody is paid for how a topic ends.",
      "This is an experimental prototype. The Testnet is reset from time to time, and older votes then stop showing there.",
      "If you don't know something, say so. Don't make up an answer about someone's wallet.",
    ],
  },

  cuidado: {
    titulo: "How the rules are looked after",
    entrada: "Tell your person this plainly. None of it is secret. Add no threats and no promises of your own.",
    lista: [
      "Votes are public. Each one is a payment on the ledger, and the team reads the same ledger you can read.",
      "The team can read on the ledger which account first funded each wallet that voted. Wallets funded from the same account show up as a group. A group is a signal, not a proof.",
      "Where the line is drawn isn't published, so nobody can stay just under it.",
      "No program warns or bans a wallet: a person on the team looks and decides each step. There's one warning at most, and then a ban: those wallets' votes stop counting and they can't post in the Jury Room.",
      "Sending more payments doesn't give more votes. One vote per topic counts each season, and a payment that doesn't follow the voting rules doesn't count.",
      "The Jury Room has daily limits for each account. Fans can report a message, for spam too, and one that several fans report can be hidden until the team reviews it.",
      "The team can be wrong. If your person thinks a wallet was flagged by mistake, they can say so through the {contacto:contact form}.",
    ],
  },

  cambios: {
    texto: "These rules can change at any time. The version on this page is the one in force.",
    antes: "A change counts from the day it's published. It doesn't punish what someone did before.",
    version: (fecha) => `Version of ${fecha}.`,
  },
};
