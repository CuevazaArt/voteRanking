// The window to pick a wallet, and what is said when signing with one that isn't Xaman
// (docs/OTHER_WALLETS.md). Same shape as es.ts.
import type { TextosDeWallets } from "./es.ts";

export const WALLETS_EN: TextosDeWallets = {
  ventana: {
    titulo: "Connect your wallet",
    que: "Pick the one you already use. Connecting is free, and your keys never leave your wallet.",
    celular: "On your phone",
    computadora: "On your computer",
    xaman: { aqui: "It opens on this phone.", codigo: "You scan a code with your phone." },
    extension: "You sign right here, in your browser.",
    lista: "Installed",
    conseguir: (w) => `Get ${w}`,
    recarga: "Already installed it? {recargar:Reload the page}",
    soloComputadora: (w) => `${w} works here from a computer, with its browser extension.`,
    prueba: "Everything happens on the XRPL Testnet, with test money.",
    cerrar: "Close",
    cancelar: "Cancel",
  },
  otras: "Use another wallet",
  conectar: {
    titulo: (w) => `Continue in ${w}`,
    preparando: "One moment…",
    cuenta: (w) => `Step 1 of 2: ${w} asks if you want to share your account with voteRanking.`,
    firma: "Step 2 of 2: sign to come in. It's free, and nothing is sent to the ledger.",
    abriendo: "Done. Opening your account…",
    noSale: (w) => `Can't see the window? Click the ${w} icon in your browser.`,
  },
  voto: {
    preparando: "Preparing your vote",
    teToca: (w) => `Your turn: sign in ${w}`,
    que: (w) => `${w} opened a window with your vote. Check that it says Testnet, then sign. We send it to XRPL for you.`,
    cancelar: "Cancel this vote",
  },
  errores: {
    no_esta: (w) => `We couldn't find ${w} in this browser. Install it and reload the page.`,
    bloqueada: (w) => `${w} is locked. Open it with your password and try again.`,
    otra_red: (w) => `${w} is on another network. Switch it to XRPL Testnet and try again.`,
    sin_permiso: (w) => `${w} is no longer connected to this site. Sign out here and connect it again.`,
    espera: (w) => `${w} stopped taking requests for a moment. Wait a little and try again.`,
    sin_cuenta: (w) => `${w} didn't share an account.`,
    falla: (w) => `${w} couldn't sign. Nothing was sent. Try again.`,
    tarda: (w) => `${w} didn't answer in time. Nothing was connected. Try again.`,
    sin_mandar: "You signed, but we couldn't confirm that your vote went out. Check your votes in a few minutes before voting again.",
    vote_changed: (w) => `What ${w} signed isn't the vote we asked for, so we didn't send it. You didn't pay anything.`,
    bad_vote_signature: "That signature isn't from the account you connected here, so we didn't send the vote. You didn't pay anything.",
    vote_stale: "Your wallet made another payment in the meantime, so this vote can't go in anymore. You didn't pay anything. Vote again.",
    vote_expired: "The time to sign ran out. You didn't pay anything. Try again.",
    no_test_xrp: "Your wallet is short on test XRP, so nothing was sent. It's free: the guide shows you how to get some.",
    wallets_off: "We haven't opened this wallet for your account yet. In the meantime, you can vote with Xaman.",
  },
};
