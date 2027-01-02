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
    fecha: "Draft of January 2, 2027.",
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
          + "You can browse the topics, charts, and Jury Room without a wallet; you only need one to vote.",
        ],
        puntos: [],
      },
      {
        titulo: "Connect your wallet and vote",
        parrafos: ["The {guia:wallet guide} walks you through it step by step, from scratch. In short:"],
        puntos: [
          "Install Xaman on your phone and create a new account, just for playing. Turn on {b:Developer mode} and switch to {b:XRPL Testnet}.",
          "Get test XRP from Xaman or from the {grifo:official faucet}. It's free and has no money value.",
          "Open a topic on voteRanking, tap {b:Vote} next to your favorite, then {b:It's my first time}. You're asked your age once each season. Then, "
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
          "{b:My vote doesn't show up.} Wait a few seconds and reload. A vote counts only once its wallet has an account here: if you paid from another app, connect that wallet on voteRanking before the season ends. You can check your votes in {misVotos:Trove}.",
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
    ledger: {
      titulo: "Read your vote on the ledger",
      entrada:
        "The ledger is the public notebook where every vote is written. It isn't ours: many computers keep the same copy. So you don't have to take our word for it. You can go and look.",
      como: {
        titulo: "How to find your vote",
        pasos: [
          "In {misVotos:Trove}, tap {botonLeer} next to one of your votes. If you've already read it, tap {botonVer}.",
          "The explorer opens: a public page that shows your payment exactly as it was written.",
          "Want to see who the vote is for? Open the second tab, {b:Detailed}, and look at the first note. It says the topic and the candidate.",
        ],
      },
      para: {
        titulo: "What you get out of it",
        puntos: [
          "{b:You check it yourself.} You see when your vote went in and which wallet signed it, without depending on us.",
          "{b:You're harder to fool.} A screenshot of a payment can be faked. Look for the payment in an explorer you opened yourself, not in a link someone sent you.",
          "{b:It works beyond voteRanking.} Every payment on the XRP Ledger is read the same way, whatever app it came from.",
          "{b:It's a skill with a future.} We believe this technology is here to stay, and that knowing how to read it will be more and more useful.",
        ],
      },
      otros:
        "The XRP Ledger isn't the only one. Bitcoin and Ethereum have their own ledgers, with their own explorers. The XRP Ledger has several explorers too: {exploradores:xrpl.org keeps a list}. For your votes, use the one we link to, because today they're on the Testnet, the practice network.",
      cuidado:
        "Reading is free, and you don't need to connect your wallet or type any key. If an explorer asks for your secret key, it's a trap. The ledger is public for everyone: whoever knows your address can see your votes. And the Testnet is reset from time to time. After a reset, older votes no longer show up there.",
    },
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
          "{b:Your age}: before your first vote of each season we ask how old you are, and we keep only a range: 13 to 17, or 18 and over. It stays linked to your wallet as a private part of your fan profile. The site doesn't show it to anyone else.",
        ],
      },
      {
        titulo: "3a. Third-party wallets",
        parrafos: [],
        puntos: [
          "The wallets you can connect with, Xaman included, are made by other companies and teams. voteRanking {b:does not control, audit, or guarantee them}, and has {b:no affiliation with, sponsorship from, or endorsement by} the people who make them.",
          "The connect window shows which ones you can use today. We may add a wallet, put it under maintenance, or remove it {b:at any time}. “Under maintenance” refers to our connection with that wallet, not to its service.",
          "Your password, your secret key, your recovery phrase, your backups, and whatever you approve in your wallet are {b:your responsibility}. voteRanking will {b:never} ask you for them, whichever wallet you use.",
          "Each wallet has its own terms and its own privacy notice. Read them before you use it.",
          "Use an account made only for the Testnet. Before you sign, check the network and the amount in your wallet.",
          "Wallet names and logos belong to their owners. They appear only so you can recognize each wallet, not as part of the rankings.",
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
        parrafos: ["These terms may change {b:at any time}. The version in force and its date will always be published on the platform."],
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
    // El sorteo de piezas únicas (docs/SORTEO.md): solo se muestra con el sorteo encendido.
    sorteo: {
      titulo: "Lucky Draw: draws of one-of-a-kind pieces",
      entrada: "How the site's draws of one-of-a-kind pieces work. The prize has no economic value, and entering costs nothing beyond what the network itself asks.",
      secciones: [
        {
          titulo: "S1. What the Lucky Draw is",
          parrafos: [
            "The Lucky Draw is a draw of the site's one-of-a-kind pieces, called Treasures, among the fans who vote and ask to enter. "
            + "It celebrates taking part: {b:nobody pays to enter, and nobody wins or loses money}.",
            "Unlike a ranking, luck decides here. Nothing is staked, and what's won has no economic value.",
          ],
          puntos: [],
        },
        {
          titulo: "S2. The prize has no economic value",
          parrafos: [],
          puntos: [
            "The prize is a {b:Treasure}: a one-of-a-kind drawing and tune, born from the hash that picked the winner and shown in their Trove.",
            "{b:It has no economic value.} It isn't money, XRP, a token, or an NFT, and it gives no right to any share, return, or ownership.",
            "{b:It can't be transferred, sold, or redeemed}, on or off the site. It belongs to the wallet that won it.",
            "voteRanking may withdraw a Treasure if the wallet that won it is banned for pretending to be many people.",
          ],
        },
        {
          titulo: "S3. Entering costs nothing beyond the network",
          parrafos: [],
          puntos: [
            "{b:voteRanking charges nothing} to enter, and there's nothing to buy to get tickets.",
            "To enter, you sign in your wallet a payment of {b:0.000001 XRP} (1 drop) to the project account. It's the minimum the network allows for "
            + "writing your entry on the ledger, plus the network's own fee. It isn't a price, and it's the same for everyone.",
            "While the project runs on the {b:Testnet}, that payment and that fee are test XRP with no value.",
            "Tickets come from following topics, which is free: today, every 3 weeks of the season in which you followed a topic earn one ticket. "
            + "{b:Boosts don't earn tickets}: paying doesn't improve your luck.",
          ],
        },
        {
          titulo: "S4. Who enters and which entries count",
          parrafos: [],
          puntos: [
            "Only those who ask are entered. Each draw needs its own signature.",
            "{b:Only an entry made from a request on the site counts.} A payment sent straight to the network with the draw's note doesn't take part. "
            + "It isn't deleted or penalized: it stays on the ledger and shows flagged on the list.",
            "Today, your first counted vote has to be 7 days old when the list closes, and with fewer than 5 people there's no draw; in that case nothing carries over to the next one.",
            "Wallets with the same origin count as one person, and banned wallets can't enter.",
            "On the site, only accounts that said they are 18 or older can enter.",
          ],
        },
        {
          titulo: "S5. How the winner is picked",
          parrafos: [],
          puntos: [
            "There's a draw every week and, at each season close, one for every topic and a general one. Each person can win one weekly draw per season.",
            "When the list of entries closes, the site publishes it with its hash. The winner comes from the hash of an XRPL ledger that doesn't exist yet "
            + "at that moment, so {b:nobody, voteRanking included, can choose it}.",
            "Anyone can redo the math with what's published.",
            "If the network no longer keeps the ledger it needs, or the test network is reset, that draw is voided.",
          ],
        },
        {
          titulo: "S6. What stays public",
          parrafos: [],
          puntos: [
            "When you enter, {b:your wallet, how many weeks you've been following topics, and your tickets} go on the draw's public list, and your entry is written on the ledger, "
            + "which is public and permanent. If you win, your wallet shows as the winner.",
            "{b:Who you voted for and which topics you follow aren't published.} If you hide your votes, the site tells you this before you sign.",
            "At each season close, the site writes a record on the ledger with the hash of the lists and the results.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Privacy notice",
    fecha: "Draft of January 2, 2027.",
    descripcion:
      "What voteRanking keeps about you today, what everyone can see, who else handles it, and how to delete it. "
      + "Provisional version.",
    entrada: "This is what the site keeps today, who can see it, and how to delete it.",
    dibujo: "A padlock decorated with a slowly turning marigold flower, next to three glowing chain blocks.",
    secciones: [
      {
        titulo: "1. What everyone can see on the XRP Ledger",
        parrafos: [
          "Voting here means sending a {b:payment on the XRP Ledger}, a public network. That makes these things {b:public and permanent}:",
        ],
        puntos: [
          "Your wallet address.",
          "The amount, the date, and the note on each vote: the community, the ranking, and the candidate. Support payments are public there too.",
          "voteRanking can't delete or hide any of that on the network.",
        ],
      },
      {
        titulo: "2. What everyone can see on this site",
        parrafos: [],
        puntos: [
          "{b:Your nickname, your drawn avatar, and your language}, if your account keeps one. The avatar is drawn from your wallet address, and we don't store it.",
          "{b:What you write in the Jury Room}: your posts, comments, and nominations, with their date and the favorite you choose to show. "
          + "They're tied to your wallet address, so someone can match your nickname to your address and your votes.",
          "{b:Your votes}. This site's public data says which wallet address cast each one, and anyone who knows yours can ask how it's voting. You can turn on "
          + "Hidden on voteRanking in your account, but your votes still show on the XRP Ledger.",
          "{b:The Fan Ranking}, only if you ask to be in it: your nickname, avatar, place, and points, tied to your address. "
          + "Money never counts. You can leave at any time, and hiding your votes takes you off it.",
          "{b:What the team decides}. The moderation log is public, and nothing is deleted from it. It says what was done and why, "
          + "and it can show the wallet address involved. It never says who reported. A wallet banned for pretending to be many people carries a public mark.",
        ],
      },
      {
        titulo: "3. What your account keeps",
        parrafos: [
          "You need to be at least 13 to have an account, and at least 18 to pay from this site. We ask your age once each season and trust your answer.",
          "On the site, only you see your topics, your ribbons, and your missions. The people who run voteRanking can read the database.",
          "By fingerprint we mean a code worked out from other data, not anything from your body.",
        ],
        puntos: [
          "{b:Your account}: your wallet address, your nickname, your language, the day you opened it, and the last time you signed in.",
          "{b:Your age range}: 13 to 17, or 18 and over. Never your exact age or your date of birth. It stays linked to your wallet as a private part of your fan profile, and the site doesn't show it to anyone else. "
          + "If you say you're under 13, we don't open an account or keep your answer.",
          "{b:Your topics}, up to three, if you choose any.",
          "{b:Your ribbons and your missions}: the order you give a ranking, and the stages and seals you've earned. A ribbon isn't a vote.",
          "{b:When you said \"I'm staying with…\"}: the topic and the day, to count your missions and your tickets. Only you see it, and it's erased with your account.",
          "{b:Your reactions and the nominations you support}. Other people only see how many there are.",
          "{b:The reports you send}: what you reported, the reason, and your note. The team reads them, and the site never shows that they came from you.",
          "{b:Your sign-ins}: a fingerprint of the key to each session, and its dates. A session lasts up to 30 days, but its record stays until you delete your account. "
          + "We also keep a fingerprint of the receipt Xaman gives us, for about a day, so it can't be used twice.",
          "{b:Your choices and any penalties}: whether you hide your votes or join the Fan Ranking, and any pauses, faults, or warnings from the team.",
        ],
      },
      {
        titulo: "4. What we keep even without an account",
        parrafos: [],
        puntos: [
          "{b:A copy of the votes}, read from the XRP Ledger, including payments that failed. We use it to count, and we haven't set an end date for it.",
          "{b:Totals with no names}. When a season closes, we keep how many votes and how many wallets each candidate had. "
          + "These totals don't say which wallets, and we keep them with no end date.",
          "{b:Where a wallet's first funds came from}. The team can look up on the XRP Ledger which account funded each wallet that voted, and keep the answer. "
          + "It helps us find people pretending to be many. Wallets funded by the same account can count as one person.",
          "{b:What you write in the contact form}: your name, your email, the reason, the message, the content you point to, the page's language, and the date. "
          + "Only the team reads it. We haven't set how long we keep it, and you can ask us to delete it.",
          "{b:A fingerprint that changes every day}. We make it from your internet address when you use the contact form or ask for a translation, "
          + "to limit how many each person sends. We store the fingerprint, not the address. After two days at most, we delete what would let us trace it back.",
        ],
      },
      {
        titulo: "5. Visits, only if you say yes",
        parrafos: [
          "If you accept measurement, we count which pages you open and when you connect a wallet, start, sign, or finish a vote (and at which step it fails), "
          + "comment, post, share, or send a contact message. We also keep the page's language and whether you came through the alpha invitation.",
          "Your browser picks a random code, and we store only a signed fingerprint of it, never your internet address or your wallet. "
          + "We don't use outside analytics services. We delete it after 90 days, and you can stop and delete it at any time at the end of this page. "
          + "If your browser asks sites not to track you, we count nothing.",
        ],
        puntos: [],
      },
      {
        titulo: "6. What stays in your browser",
        parrafos: [],
        puntos: [
          "{b:Up to two cookies}: one keeps your session open, and the other remembers the language you chose for a year. Neither follows you to other sites.",
          "{b:Notes that stay in this browser}: your sound and appearance settings, the favorites you pick without a wallet, what you've already seen, whether a wallet was connected here, "
          + "and your answer about measurement. If you connect Xaman, its sign-in receipt stays here too.",
          "{b:If you connect a wallet that isn't Xaman}: which one it is and your account address, until you sign out. Also a mark that you didn't come in with Xaman last time, until you come in with it again.",
          "{b:What you write in the Jury Room before you post it}: the text, the title and the favorite you picked, for up to 7 days. We don't receive it until you post it, and it's erased when you post or discard it.",
          "{b:A payment waiting for your signature}: your wallet address, the amount, the time, the Xaman link and, for a vote, the ranking and the candidate. "
          + "It lets you pick it up again and keeps you from paying twice. The request expires in Xaman after 10 minutes. The note is erased when the payment is confirmed or canceled; "
          + "if you close the page before that, it is erased when you open the site again after the request expires or, if you did sign, once your vote is counted or an hour has passed. "
          + "When you sign out, delete your account or come in with another wallet, your address, the ranking and the candidate are erased right away; if the request can still be signed, only its number, the amount and the time stay until it expires.",
          "{b:The time you last opened your session}, to let your other tabs know.",
          "{b:The ribbons you make without an account}. When you sign in, they can move to your account.",
          "{b:A one-day mark}, if we couldn't open an account for you. It doesn't say why.",
          "You can erase all of this by clearing this site's data in your browser.",
        ],
      },
      {
        titulo: "7. Who else handles your data",
        parrafos: [],
        puntos: [
          "{b:Vercel, Render, and Neon}. Vercel delivers the pages, Render runs the server, and Neon keeps the database. The server and the database are in the United States. "
          + "Vercel and Render receive your internet address. Their technical logs can keep it along with the page, the search, or the wallet address in the request. "
          + "How long depends on each provider, and we haven't set a limit.",
          "{b:GitHub} stores an encrypted copy of the database that we make every day. Each copy is deleted after 14 days.",
          "{b:Extra copies}. Before big changes and tests, we make full copies of the database at Neon. We haven't set an end date for them. "
          + "What you delete stays in these copies, and in the daily ones, until each copy is deleted.",
          "{b:Xaman}. When you connect or sign, your browser talks to Xaman directly. Xaman receives your internet address and what you're about to sign, "
          + "including the ranking and the candidate, and it tells us which wallet signed.",
          "{b:The other wallets}. If you connect one that isn't Xaman, your browser hands it what you're about to sign directly, including the ranking and the candidate. If that wallet opens a window on its own site, it also receives your internet address. We receive your account address and what you signed, and we are the ones who send it to XRP Ledger.",
          "{b:Anthropic} translates Jury Room messages when someone taps Translate, using its Claude model. It receives only the text of the message or title, "
          + "not the wallet of whoever wrote it or asked for it. We keep the translation to show it to the next person.",
          "{b:Social networks} receive nothing from this site until you tap their button to share.",
          "Each of these services, and the servers of the XRP Ledger, has its own privacy policy.",
        ],
      },
      {
        titulo: "8. What we don't do",
        parrafos: [],
        puntos: [
          "We don't ask for your secret key or your recovery phrase.",
          "We don't sell personal data.",
          "We don't link your wallet to your real identity unless you make it public yourself.",
          "We don't ask for your email, country, gender, or location to open an account, and we don't guess your topics from your votes.",
        ],
      },
      {
        titulo: "9. What you can delete, and what stays",
        parrafos: [],
        puntos: [
          "{b:At any time}, you can delete your topics, your language, your ribbons, and your reactions. You can also change or delete your nickname, and a random one takes its place.",
          "{b:If you remove a post}, we erase its text, its reactions, the favorite it showed, and its saved translations. "
          + "A mark that a post was there stays, and so does the title of a thread or the name of a nomination.",
          "{b:If you delete your account}, we erase your nickname, topics, language, ribbons, reactions, missions, sessions, and place in the Fan Ranking right away. "
          + "Your age range is erased 30 days after you gave it. If your votes were hidden here, they stop being hidden.",
          "{b:What stays}: your votes, your posts and comments without your nickname and next to your shortened address, "
          + "the nominations you made or supported, your reports, and the team's decisions. If you don't want to leave your posts, remove them first.",
          "{b:Posts the team hides} are kept so they can be reviewed. If the team takes a post down over a threat, personal data, or illegal content, its text is erased.",
        ],
      },
      {
        titulo: "10. Your rights, and what's still missing",
        parrafos: [
          "You can ask for access to, correction of, or deletion of the data that voteRanking keeps off-chain from the site's "
          + "{contacto:contact form}, with the reason {motivoDatos}. When you send it, you get a reference number on screen.",
          "Still to be defined: who is responsible for the project, its address, a contact email, and the rights that apply in each country.",
        ],
        puntos: [],
      },
    ],
  },
};
