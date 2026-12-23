// Support, terms, and privacy in US English (en-US). A DRAFT translation of
// es.ts (the source text), with exactly the same shape. The legal texts are
// drafts that a lawyer still has to review.
import type { TextosLegales } from "./tipos.ts";

export const EN: TextosLegales = {
  enlaces: { soporte: "Help", terminos: "Terms", privacidad: "Privacy" },
  indice: "On this page",
  aviso: {
    titulo: "Provisional version",
    texto:
      "This text is a draft prepared without legal advice. It is not a document in force and is not legal advice. "
      + "A lawyer in the jurisdiction where the project operates must review it before it is published as final, "
      + "so it may change.",
    traduccion: "This text was translated from Spanish, and the translation is a draft too.",
    fecha: "Draft of December 22, 2026.",
  },

  soporte: {
    titulo: "Help",
    descripcion:
      "Help with connecting your Xaman wallet and voting on voteRanking, which today runs only on the XRPL Testnet. "
      + "Common questions and how to write to the team.",
    entrada: "Something not working? Here's what people ask most. If you can't find it, write to us: a real person reads it.",
    dibujo: "A paper lantern swinging gently and lighting up a phone with a green check mark on its screen.",
    secciones: [
      {
        titulo: "Before you start",
        parrafos: [
          "voteRanking is an experimental prototype. It runs {b:only on the XRPL Testnet}, with test XRP that isn't worth any money. "
          + "You can browse the rankings, charts, and forum without a wallet; you only need one to vote.",
        ],
        puntos: [],
      },
      {
        titulo: "Connect Xaman and vote",
        parrafos: ["The {guia:wallet guide} walks you through it step by step, from scratch. In short:"],
        puntos: [
          "Install Xaman on your phone and create a new account, just for playing. Turn on {b:Developer mode} and switch to {b:XRPL Testnet}.",
          "Get test XRP from Xaman or from the {grifo:official faucet}. It's free and has no money value.",
          "Open a ranking on voteRanking, tap the vote button next to your favorite, and connect Xaman: "
          + "on a computer you scan a QR code; on a phone, Xaman opens from the page.",
          "Check that Xaman says {b:XRPL Testnet}, then slide to sign. Your vote is confirmed a few seconds later.",
        ],
      },
      {
        titulo: "If something goes wrong",
        parrafos: [],
        puntos: [
          "{b:The signing request no longer works.} Xaman requests expire after a while. Vote again from the site and a new one is created.",
          "{b:Xaman says the account doesn't exist.} On the Testnet, an account starts to exist when it receives test XRP. Get some from the faucet and try again.",
          "{b:Xaman is on the wrong network.} To vote today, the account must be on the Testnet. The {guia:guide} shows how to check.",
          "{b:My vote doesn't show up.} Wait a few seconds and reload. You can check your votes in {misVotos:My votes}.",
          "{b:The Xaman app won't open or gets stuck.} For problems with the app, {ayudaXaman:Xaman's official help} is the best place.",
        ],
      },
      {
        titulo: "Keep your wallet safe",
        parrafos: [
          "voteRanking will {b:never} ask for your secret key or your recovery phrase. If someone asks you for them "
          + "in voteRanking's name, it isn't us. Transactions on the XRPL are public and irreversible: "
          + "check every signature before you approve it.",
        ],
        puntos: [],
      },
      {
        titulo: "Write to us",
        parrafos: ["For anything that needs the team, use the {contacto:contact form}. No wallet or account needed. Pick the reason that fits best:"],
        puntos: [
          "{motivoFalla}: if something on the site isn't working.",
          "{motivoDatos}: to ask for access to, correction of, or deletion of your data.",
          "{motivoRetiro}: to ask for content to be taken down.",
        ],
      },
    ],
    relacionadas: "You can also read the {terminos:terms of use} and the {privacidad:privacy notice}.",
  },

  terminos: {
    titulo: "Terms of use",
    descripcion:
      "The rules for using voteRanking, an experimental prototype on the XRPL Testnet: voting is not betting, "
      + "no custody of funds, and no warranties. Provisional version.",
    entrada: "The rules for using voteRanking. Voting is giving your opinion: it's not betting or investing.",
    dibujo: "A papel picado scroll with a pencil still writing lines, among twinkling little stars.",
    secciones: [
      {
        titulo: "0. Experimental prototype",
        parrafos: [
          "voteRanking is an {b:experimental prototype} that runs {b:only on the XRPL Testnet}, with test XRP "
          + "{b:with no economic value}. It doesn't use real money. Nothing on the platform is an offer, a bet, a game of chance, "
          + "an investment, or an invitation to buy assets.",
        ],
        puntos: [],
      },
      {
        titulo: "1. What voteRanking is",
        parrafos: [
          "voteRanking is a platform for collective ranking and ordering. Fan communities create rankings, "
          + "nominate candidates, and vote on their order using XRP Ledger (\"XRPL\") wallets.",
        ],
        puntos: [],
      },
      {
        titulo: "2. Voting is not betting",
        parrafos: [],
        puntos: [
          "A vote is an {b:expression of preference}, not a bet, a game of chance, or an investment.",
          "{b:No one receives money, XRP, tokens, or economic prizes} for the outcome of a ranking.",
          "The only outcome of voting is the candidate's {b:position} in the ranking and, for the fan, their position in the fan ranking.",
          "The drops paid to vote again are a {b:contribution to the project} for its maintenance and development. "
          + "{b:They are not refundable} and give no right to any share, return, or ownership.",
        ],
      },
      {
        titulo: "3. Wallets and transactions",
        parrafos: [],
        puntos: [
          "To vote, you use your own XRPL wallet. You hold your keys; voteRanking will {b:never} ask for your secret key or your recovery phrase.",
          "Transactions on the XRPL are {b:public and irreversible}. Check every payment before you sign it.",
          "The XRP reserve that the XRPL locks when an account is activated is required by the network, not by voteRanking.",
          "While the project operates on the {b:Testnet}, votes use test XRP with no value.",
        ],
      },
      {
        titulo: "4. Your vote, Boosts, and rules",
        parrafos: [],
        puntos: [
          "Each wallet has one vote per ranking and per season, called “Your vote”. It has no price beyond the network's own minimum amount and fee. Additional votes, called “Boosts”, cost drops according to the published table.",
          "The cost rules may change between seasons; changes will be announced before they apply.",
          "Boosts cost the higher of two prices: one rises with each Boost from your wallet, the other with the Boosts the candidate already has that season, from any wallet. The scale is fixed when each season opens.",
          "Fair play: spending a lot from your own wallet is allowed, at a price that keeps rising. Pretending to be many people is not: wallet farms, bots, fake accounts, and votes spread across wallets controlled by the same person or group are prohibited, as are attacks on the platform and exploiting bugs.",
          "Penalty for pretending to be many: one warning to every wallet involved, then a ban with no second chance. Banned wallets lose their votes and their access to the forum, are publicly marked as sanctioned, and the account that funded them can be blacklisted. If you think a wallet was flagged by mistake, tell us through the {contacto:contact form}.",
        ],
      },
      {
        titulo: "5. User content",
        parrafos: [],
        puntos: [
          "What you post (nominations, names, forum comments, images) must respect the {politica:content policy}.",
          "You keep your rights to your content and grant voteRanking a non-exclusive, free license to "
          + "show it on the platform and in its non-profit promotion.",
          "Candidates' names and brands belong to their owners. Mentioning them in a ranking implies no affiliation or endorsement.",
        ],
      },
      {
        titulo: "5a. No affiliation with rights holders",
        parrafos: [],
        puntos: [
          "voteRanking {b:has no relationship with, sponsorship from, or endorsement by} the owners of the characters, works, brands, or people that appear in the rankings.",
          "Rankings name candidates {b:in text only}, as an expression of fan opinion.",
          "{b:Official images and logos} are shown only under license from the rights holder.",
          "{b:Donated art} is shown only under the project's donation license.",
          "{b:Fan art} is always shown as fan art, with credit to its author, and {b:never as official}.",
        ],
      },
      {
        titulo: "6. No custody of funds",
        parrafos: [],
        puntos: [
          "voteRanking and its operators {b:do not hold, keep, manage, or control} users' funds, private keys, recovery phrases, or wallets.",
          "Each user signs their transactions with their own wallet and is solely responsible for it.",
          "voteRanking is not a bank, exchange, betting house, investment platform, or virtual asset service provider.",
        ],
      },
      {
        titulo: "7. No warranties",
        parrafos: [
          "voteRanking is provided {b:\"as is\" and \"as available\"}, without warranties of any kind, express or implied, "
          + "including those of operation, merchantability, fitness for a particular purpose, accuracy of the rankings, "
          + "security, or freedom from errors.",
        ],
        puntos: [],
      },
      {
        titulo: "8. Limitation of liability",
        parrafos: ["To the fullest extent permitted by applicable law:"],
        puntos: [
          "voteRanking, its operators, collaborators, and contributors {b:will not be liable} for direct, indirect, "
          + "incidental, special, consequential, or punitive damages, or for loss of funds, data, profits, or opportunities, "
          + "arising from the use of, or inability to use, the platform.",
          "This includes losses caused by user error, failures or changes in the XRPL network, third-party wallets or services, "
          + "cyberattacks, or software errors.",
          "If any liability cannot be excluded, it will be limited to the amount the user contributed to voteRanking "
          + "in the previous twelve months, or to the minimum permitted by law.",
          "The user uses the platform at their own risk and agrees to hold voteRanking harmless from claims "
          + "arising from their misuse.",
        ],
      },
      {
        titulo: "9. Changes",
        parrafos: ["These terms may be updated. The version in force and its date will always be published on the platform."],
        puntos: [],
      },
      {
        titulo: "10. Contact and applicable law",
        parrafos: [
          "To write to the team, use the site's {contacto:contact form}.",
          "Still to be defined: responsible entity, contact email, jurisdiction, and applicable law.",
        ],
        puntos: [],
      },
    ],
    contenido: {
      titulo: "Content and takedown policy",
      entrada: "What content is allowed on voteRanking and how to ask for something to be taken down.",
      secciones: [
        {
          titulo: "1. What is allowed",
          parrafos: [
            "voteRanking is open about topics: any community can rank anything, however trivial. "
            + "Passionate debate between fans is expected.",
          ],
          puntos: [],
        },
        {
          titulo: "1a. Names, images, and non-affiliation notice",
          parrafos: ["voteRanking has no relationship with the owners of the characters, works, or brands named in the rankings."],
          puntos: [
            "{b:Names in text:} allowed for giving opinions and comparing.",
            "{b:Official images and logos:} only under license from the rights holder.",
            "{b:Donated art:} only under the project's donation license.",
            "{b:Fan art:} labeled as fan art, with credit to its author, and never presented as official.",
            "A candidate without a licensed image is shown with its name and a generic voteRanking design.",
          ],
        },
        {
          titulo: "2. What is not allowed",
          parrafos: [],
          puntos: [
            "Illegal content, or content that promotes violence, hatred, or harassment against people or groups.",
            "Sexual content involving minors, without exception.",
            "Third parties' personal data without their consent (addresses, phone numbers, documents).",
            "Rankings designed to humiliate or single out private individuals.",
            "Impersonating rights holders or presenting fan art as official.",
            "Spam, scams, or malicious links.",
          ],
        },
        {
          titulo: "3. How to ask for something to be taken down",
          parrafos: ["Anyone can ask for content to be taken down, especially copyright or trademark holders:"],
          puntos: [
            "Identify the content (link or name of the ranking and candidate).",
            "Explain the reason (copyright, trademark, privacy, other).",
            "If you are a rights holder, name the protected work and state in good faith that the use is not authorized.",
            "Send the request from the site's {contacto:contact form}, with the reason {motivoRetiro}. "
            + "When you send it, you get a reference number on screen: keep it.",
          ],
        },
        {
          titulo: "After you ask",
          parrafos: [
            "voteRanking will review the request and, if appropriate, hide the content from the platform. Whoever posted the content "
            + "will be able to respond. Votes and records already written to the XRPL are immutable; what is removed is their display on voteRanking.",
          ],
          puntos: [],
        },
        {
          titulo: "4. Moderation",
          parrafos: [
            "Each person posts in their own name, not voteRanking's. Moderation combines community reports and review by the team, and it limits the reach of whoever spreads hatred:",
          ],
          puntos: [
            "First confirmed fault: the post is folded and loses its share card.",
            "Second: their new posts are only visible to them and the team until the team approves them.",
            "Third: they can no longer write in the forum.",
            "Threats, other people's personal data and child sexual abuse material are removed as soon as we're told, and they count as a fault.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Privacy notice",
    descripcion:
      "What data voteRanking handles, what is public by nature on the XRP Ledger, and how to ask for access to, "
      + "correction of, or deletion of your data. Provisional version.",
    entrada: "Voting on voteRanking leaves a public trace on the chain. Here's what's public, what we keep, and what we don't do.",
    dibujo: "A padlock decorated with a slowly turning marigold flower, next to three glowing chain blocks.",
    secciones: [
      {
        titulo: "1. What is public by nature",
        parrafos: [
          "Voting on voteRanking means sending a {b:payment on the XRP Ledger}. That makes the following {b:public and permanent}, for anyone who looks at the network:",
        ],
        puntos: [
          "Your wallet address.",
          "The amount, date, and memo of the vote (community, ranking, and candidate).",
          "voteRanking cannot delete or hide that data from the network.",
        ],
      },
      {
        titulo: "2. What voteRanking handles",
        parrafos: [],
        puntos: [
          "{b:Wallet address and votes}, read from the XRPL to calculate rankings and the fan ranking.",
          "{b:Data you choose to provide}, such as an alias, your participation in the forum, or the credit for a donation.",
          "{b:What you write in the contact form}: your name, your email, the reason, and the message, with its date, so we can help you. "
          + "Only the team reads it. Your internet address is not stored: only a fingerprint that changes every day and is used to limit submissions. "
          + "How long these messages are kept is still to be defined.",
          "{b:Forum translations}: when someone taps Translate on a forum message, the text of that message is sent to an automatic "
          + "translation provider, and the translation is stored to show to whoever asks for it later. To limit how many translations "
          + "each visitor requests, a fingerprint that changes every day is stored, not your internet address. If you take your message down, "
          + "its stored translations are deleted too.",
          "{b:Minimal technical data} to run the site (for example, server logs), kept for as long as needed.",
          "{b:One-tap reports}: when you tap Report, we store what you reported, the page, the time, and the page's language. If your account is open, "
          + "we store your wallet too; if not, a fingerprint that changes every day, never your internet address. Only the team sees it. "
          + "It is deleted after 30 days, a period still under legal review.",
          "{b:Visits, only if you say yes}: if you accept measurement in the site's notice, we count which pages you open and when you connect a wallet, start, sign or finish a vote (and at which step a vote fails), comment, share, or send a contact message, along with the page's language and whether you came through the alpha invitation. Your browser picks a random code, and we store only a signed fingerprint of it, never your internet address. We don't use outside analytics services. It is deleted after 90 days, and you can stop and delete it at any time on this page. If your browser asks sites not to track you, we count nothing.",
        ],
      },
      {
        titulo: "3. What we don't do",
        parrafos: [],
        puntos: [
          "We don't ask for your secret key or your recovery phrase.",
          "We don't sell personal data.",
          "We don't link your wallet to your real identity unless you make it public yourself.",
        ],
      },
      {
        titulo: "4. Third-party services",
        parrafos: [
          "Wallets (for example, Xaman) and XRPL nodes have their own privacy policies.",
          "Automatic translation is done by Anthropic (the Claude model), which receives only the text of the message or title "
          + "being translated, without the wallet of whoever wrote it or whoever asks for it. Anthropic has its own privacy policy. "
          + "Pending: review with a lawyer the provider's data use terms and whether a notice is needed next to the button.",
        ],
        puntos: [],
      },
      {
        titulo: "5. Your rights",
        parrafos: [
          "You can ask for access to, correction of, or deletion of the data that voteRanking keeps off-chain from the site's "
          + "{contacto:contact form}, with the reason {motivoDatos}. When you send it, you get a reference number on screen.",
          "Still to be defined: a contact email, once the project has a domain, and the rights that apply depending on the jurisdiction.",
        ],
        puntos: [],
      },
    ],
  },
};
