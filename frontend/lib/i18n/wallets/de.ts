// Das Fenster zum Auswählen der Wallet und was beim Signieren mit einer anderen als Xaman
// gesagt wird (docs/OTHER_WALLETS.md). Gleiche Form wie es.ts.
import type { TextosDeWallets } from "./es.ts";

export const WALLETS_DE: TextosDeWallets = {
  ventana: {
    titulo: "Verbinde deine Wallet",
    que: "Nimm die, die du schon nutzt. Verbinden ist kostenlos, und deine Schlüssel verlassen deine Wallet nie.",
    celular: "Auf deinem Handy",
    computadora: "Auf deinem Computer",
    xaman: { aqui: "Öffnet sich auf diesem Handy.", codigo: "Du scannst einen Code mit deinem Handy." },
    extension: "Du signierst gleich hier im Browser.",
    lista: "Installiert",
    conseguir: (w) => `${w} holen`,
    recarga: "Schon installiert? {recargar:Seite neu laden}",
    soloComputadora: (w) => `${w} funktioniert hier am Computer, mit der Browser-Erweiterung.`,
    prueba: "Alles läuft im XRPL Testnet, mit Testgeld.",
    cerrar: "Schließen",
    cancelar: "Abbrechen",
  },
  otras: "Andere Wallet nutzen",
  conectar: {
    titulo: (w) => `Weiter in ${w}`,
    preparando: "Einen Moment…",
    cuenta: (w) => `Schritt 1 von 2: ${w} fragt, ob du dein Konto mit voteRanking teilen möchtest.`,
    firma: "Schritt 2 von 2: Signiere, um dich anzumelden. Das ist kostenlos, und nichts geht an das Netzwerk.",
    abriendo: "Fertig. Dein Konto wird geöffnet…",
    noSale: (w) => `Du siehst das Fenster nicht? Klicke auf das ${w}-Symbol in deinem Browser.`,
  },
  voto: {
    preparando: "Deine Stimme wird vorbereitet",
    teToca: (w) => `Du bist dran: Signiere in ${w}`,
    que: (w) => `${w} hat ein Fenster mit deiner Stimme geöffnet. Prüfe, ob dort Testnet steht, und signiere. Wir schicken sie an XRPL.`,
    cancelar: "Diese Stimme abbrechen",
  },
  errores: {
    no_esta: (w) => `Wir haben ${w} in diesem Browser nicht gefunden. Installiere es und lade die Seite neu.`,
    bloqueada: (w) => `${w} ist gesperrt. Öffne es mit deinem Passwort und versuche es noch einmal.`,
    otra_red: (w) => `${w} ist in einem anderen Netzwerk. Wechsle zu XRPL Testnet und versuche es noch einmal.`,
    sin_permiso: (w) => `${w} ist nicht mehr mit dieser Seite verbunden. Melde dich hier ab und verbinde es neu.`,
    espera: (w) => `${w} nimmt gerade keine Anfragen an. Warte kurz und versuche es noch einmal.`,
    sin_cuenta: (w) => `${w} hat kein Konto geteilt.`,
    falla: (w) => `${w} konnte nicht signieren. Es wurde nichts gesendet. Versuche es noch einmal.`,
    tarda: (w) => `${w} hat nicht rechtzeitig geantwortet. Es wurde nichts verbunden. Versuche es noch einmal.`,
    sin_mandar: "Du hast signiert, aber wir konnten nicht bestätigen, dass deine Stimme gesendet wurde. Sieh in ein paar Minuten bei deinen Stimmen nach, bevor du noch einmal abstimmst.",
    vote_changed: (w) => `Was ${w} signiert hat, ist nicht die Stimme, um die wir gebeten haben. Wir haben sie nicht gesendet, und du hast nichts bezahlt.`,
    bad_vote_signature: "Diese Signatur gehört nicht zu dem Konto, das du hier verbunden hast. Wir haben die Stimme nicht gesendet, und du hast nichts bezahlt.",
    vote_stale: "Deine Wallet hat inzwischen eine andere Zahlung gemacht, deshalb kommt diese Stimme nicht mehr durch. Du hast nichts bezahlt. Stimme noch einmal ab.",
    vote_expired: "Die Zeit zum Signieren ist abgelaufen. Du hast nichts bezahlt. Versuche es noch einmal.",
    no_test_xrp: "Deiner Wallet fehlt Test-XRP, deshalb wurde nichts gesendet. Es ist kostenlos: Die Anleitung zeigt dir, wie du es bekommst.",
    wallets_off: "Diese Wallet ist für dein Konto noch nicht freigeschaltet. Bis dahin kannst du mit Xaman abstimmen.",
  },
};
