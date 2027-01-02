// Soporte, términos y privacidad en alemán de Alemania (de-DE). Traducción
// BORRADOR de es.ts (el texto de origen), con exactamente la misma forma.
// Tratamiento de "du", como lib/i18n/de.ts. Los textos legales son borradores
// que todavía debe revisar un abogado.
import type { TextosLegales } from "./tipos.ts";

export const DE: TextosLegales = {
  enlaces: { soporte: "Hilfe", terminos: "Nutzungsbedingungen", privacidad: "Datenschutz" },
  indice: "Auf dieser Seite",
  aviso: {
    titulo: "Vorläufige Fassung",
    texto:
      "Dieser Text ist ein Entwurf, der ohne Rechtsberatung erstellt wurde. Er ist kein geltendes Dokument und "
      + "stellt keine Rechtsberatung dar. Eine Anwältin oder ein Anwalt in der Rechtsordnung, in der das Projekt "
      + "betrieben wird, muss ihn prüfen, bevor er als endgültig veröffentlicht wird; er kann sich also noch ändern.",
    traduccion: "Dieser Text wurde aus dem Spanischen übersetzt, und auch die Übersetzung ist ein Entwurf.",
    fecha: "Entwurf vom 2. Januar 2027.",
  },

  soporte: {
    titulo: "Hilfe",
    descripcion:
      "Hilfe beim Verbinden deiner Xaman-Wallet und beim Abstimmen auf voteRanking, das heute nur im XRPL Testnet läuft. "
      + "Häufige Fragen und wie du dem Team schreibst.",
    entrada:
      "Klappt etwas nicht? Hier steht, was am häufigsten gefragt wird. Und wenn du es nicht findest, schreib uns: "
      + "Ein Mensch liest deine Nachricht.",
    dibujo: "Eine Papierlaterne, die sanft schaukelt und ein Handy mit einem grünen Häkchen auf dem Bildschirm beleuchtet.",
    secciones: [
      {
        titulo: "Bevor du loslegst",
        parrafos: [
          "voteRanking ist ein experimenteller Prototyp. Es läuft {b:nur im XRPL Testnet}, mit Test-XRP, "
          + "die kein Geld wert sind. Themen, Diagramme und den Jury-Raum kannst du ohne Wallet ansehen; die Wallet brauchst du nur zum Abstimmen.",
        ],
        puntos: [],
      },
      {
        titulo: "Wallet verbinden und abstimmen",
        parrafos: ["Die {guia:Wallet-Anleitung} erklärt alles Schritt für Schritt, von Anfang an. Kurz gesagt:"],
        puntos: [
          "Installier Xaman auf deinem Handy und leg ein neues Konto an, nur zum Spielen. Schalte den {b:Developer mode} ein und wechsle zu {b:XRPL Testnet}.",
          "Hol dir Test-XRP über Xaman oder beim {grifo:offiziellen Faucet}. Das ist kostenlos und kein Geld wert.",
          "Öffne ein Thema auf voteRanking, tipp neben deinem Favoriten auf {b:Abstimmen} und dann auf {b:Das ist mein erstes Mal}. Du wirst einmal pro Saison nach deinem Alter gefragt. "
          + "Danach scannst du am Computer einen QR-Code; am Handy öffnet sich Xaman direkt von der Seite aus.",
          "Prüf in Xaman, dass dort {b:XRPL Testnet} steht, und wisch zum Signieren. Ein paar Sekunden später ist die Stimme bestätigt.",
        ],
      },
      {
        titulo: "Wenn etwas schiefgeht",
        parrafos: [],
        puntos: [
          "{b:Die Signaturanfrage funktioniert nicht mehr.} Anfragen von Xaman laufen nach einer Weile ab. Stimm auf der Seite noch einmal ab, dann wird eine neue erstellt.",
          "{b:Xaman sagt, dass das Konto nicht existiert.} Im Testnet existiert ein Konto erst, wenn es Test-XRP erhält. Hol dir welche beim Faucet und versuch es noch einmal.",
          "{b:Xaman ist im falschen Netzwerk.} Um heute abzustimmen, muss das Konto ein Testnet-Konto sein. In der {guia:Anleitung} steht, wie du das prüfst.",
          "{b:Meine Stimme taucht nicht auf.} Warte ein paar Sekunden und lade die Seite neu. Eine Stimme zählt erst, wenn ihre Wallet hier ein Konto hat: Hast du aus einer anderen App bezahlt, verbinde diese Wallet auf voteRanking, bevor die Saison endet. Deine Stimmen findest du in {misVotos:Trove}.",
          "{b:Die Xaman-App öffnet sich nicht oder hängt.} Bei Problemen mit der App ist die {ayudaXaman:offizielle Hilfe von Xaman} die beste Anlaufstelle.",
        ],
      },
      {
        titulo: "Pass auf deine Wallet auf",
        parrafos: [
          "voteRanking wird dich {b:niemals} nach deinem geheimen Schlüssel oder deiner Wiederherstellungsphrase fragen. Wenn jemand "
          + "im Namen von voteRanking danach fragt, sind wir das nicht. Transaktionen auf XRPL sind öffentlich und unumkehrbar: "
          + "Prüf jede Signatur, bevor du sie freigibst.",
        ],
        puntos: [],
      },
      {
        titulo: "Schreib uns",
        parrafos: [
          "Für alles, wofür du das Team brauchst, nutz das {contacto:Kontaktformular}. Du brauchst weder Wallet noch Konto. Wähl den Grund, der am besten passt:",
        ],
        puntos: [
          "{motivoFalla}: wenn auf der Seite etwas nicht funktioniert.",
          "{motivoDatos}: um Auskunft über deine Daten, ihre Berichtigung oder ihre Löschung zu verlangen.",
          "{motivoRetiro}: um die Entfernung eines Inhalts zu beantragen.",
        ],
      },
    ],
    ledger: {
      titulo: "Lies deine Stimme im Ledger",
      entrada:
        "Das Ledger ist das öffentliche Heft, in das jede Stimme geschrieben wird. Es gehört nicht uns: Viele Computer bewahren die gleiche Kopie auf. Du musst uns also nicht einfach glauben, du kannst selbst nachsehen.",
      como: {
        titulo: "So findest du deine Stimme",
        pasos: [
          "Tipp in {misVotos:Trove} neben einer deiner Stimmen auf {botonLeer}. Hast du sie schon gelesen, tipp auf {botonVer}.",
          "Der Explorer öffnet sich: eine öffentliche Seite, die deine Zahlung genau so zeigt, wie sie eingetragen wurde.",
          "Willst du sehen, für wen die Stimme ist? Öffne den zweiten Tab, {b:Detailed}, und sieh dir die erste Notiz an. Dort stehen Thema und Kandidat.",
        ],
      },
      para: {
        titulo: "Was du davon hast",
        puntos: [
          "{b:Du prüfst es selbst.} Du siehst, wann deine Stimme ankam und welche Wallet sie signiert hat, ohne auf uns angewiesen zu sein.",
          "{b:Du bist schwerer zu täuschen.} Ein Screenshot einer Zahlung lässt sich fälschen. Such die Zahlung in einem Explorer, den du selbst geöffnet hast, nicht über einen zugeschickten Link.",
          "{b:Es hilft dir auch anderswo.} Jede Zahlung im XRP Ledger liest man auf die gleiche Weise, egal aus welcher App sie kommt.",
          "{b:Es ist eine Fähigkeit mit Zukunft.} Wir glauben, dass diese Technik bleibt und dass es immer nützlicher wird, sie lesen zu können.",
        ],
      },
      otros:
        "Das XRP Ledger ist nicht das einzige. Bitcoin und Ethereum haben eigene Ledger mit eigenen Explorern. Auch für das XRP Ledger gibt es mehrere: {exploradores:xrpl.org führt eine Liste}, auf Englisch. Nimm für deine Stimmen den, den wir verlinken, denn heute liegen sie im Testnet, dem Übungsnetz.",
      cuidado:
        "Lesen kostet nichts, und du musst weder deine Wallet verbinden noch einen Schlüssel eingeben. Fragt ein Explorer nach deinem geheimen Schlüssel, ist es eine Falle. Das Ledger ist für alle öffentlich: Wer deine Adresse kennt, kann deine Stimmen sehen. Und das Testnet wird ab und zu zurückgesetzt. Danach sind ältere Stimmen dort nicht mehr zu finden.",
    },
    relacionadas: "Du kannst auch die {terminos:Nutzungsbedingungen} und die {privacidad:Datenschutzhinweise} lesen.",
  },

  terminos: {
    titulo: "Nutzungsbedingungen",
    descripcion:
      "Die Regeln für die Nutzung von voteRanking, einem experimentellen Prototyp im XRPL Testnet: Abstimmen ist kein Wetten, "
      + "keine Verwahrung von Geldern und keine Gewährleistung. Vorläufige Fassung.",
    entrada: "Die Regeln für die Nutzung von voteRanking. Abstimmen heißt, seine Meinung zu sagen: Es ist weder Wetten noch Investieren.",
    dibujo: "Eine Schriftrolle aus Papel picado mit einem Bleistift, der noch Zeilen schreibt, zwischen funkelnden Sternchen.",
    secciones: [
      {
        titulo: "0. Experimenteller Prototyp",
        parrafos: [
          "voteRanking ist ein {b:experimenteller Prototyp}, der {b:nur im XRPL Testnet} läuft, mit Test-XRP "
          + "{b:ohne wirtschaftlichen Wert}. Es wird kein echtes Geld verwendet. Nichts auf der Plattform ist ein Angebot, eine Wette, "
          + "ein Glücksspiel, eine Geldanlage oder eine Aufforderung zum Kauf von Vermögenswerten.",
        ],
        puntos: [],
      },
      {
        titulo: "1. Was voteRanking ist",
        parrafos: [
          "voteRanking ist eine Plattform für gemeinsames Einstufen und Ordnen. Fan-Communitys erstellen Rankings, "
          + "nominieren Kandidaten und stimmen mit Wallets des XRP Ledger („XRPL“) über ihre Reihenfolge ab.",
        ],
        puntos: [],
      },
      {
        titulo: "2. Abstimmen ist kein Wetten",
        parrafos: [],
        puntos: [
          "Eine Stimme ist ein {b:Ausdruck einer Vorliebe}, keine Wette, kein Glücksspiel und keine Geldanlage.",
          "{b:Niemand erhält Geld, XRP, Tokens oder geldwerte Preise} für das Ergebnis eines Rankings.",
          "Das einzige Ergebnis einer Stimme ist der {b:Platz} des Kandidaten im Ranking und, für den Fan, sein Platz in der Fan-Rangliste.",
          "Die Drops, die für erneutes Abstimmen bezahlt werden, sind ein {b:Beitrag zum Projekt} für dessen Betrieb und Weiterentwicklung. "
          + "{b:Sie werden nicht erstattet} und begründen keinerlei Anspruch auf Beteiligung, Rendite oder Eigentum.",
        ],
      },
      {
        titulo: "3. Wallets und Transaktionen",
        parrafos: [],
        puntos: [
          "Zum Abstimmen nutzt du deine eigene XRPL-Wallet. Du verwahrst deine Schlüssel selbst; voteRanking wird dich {b:niemals} nach deinem geheimen Schlüssel oder deiner Wiederherstellungsphrase fragen.",
          "Transaktionen auf XRPL sind {b:öffentlich und unumkehrbar}. Prüf jede Zahlung, bevor du sie signierst.",
          "Die XRP-Reserve, die XRPL bei der Aktivierung eines Kontos sperrt, verlangt das Netzwerk, nicht voteRanking.",
          "Solange das Projekt im {b:Testnet} betrieben wird, verwenden die Stimmen Test-XRP ohne Wert.",
          "{b:Dein Alter}: Vor deiner ersten Stimme in jeder Saison fragen wir, wie alt du bist, und speichern nur eine Gruppe: 13 bis 17 oder ab 18. Sie bleibt als privater Teil deines Fan-Profils mit deiner Wallet verknüpft. Die Seite zeigt sie sonst niemandem.",
        ],
      },
      {
        titulo: "3a. Wallets von Dritten",
        parrafos: [],
        puntos: [
          "Die Wallets, mit denen du dich verbinden kannst, auch Xaman, stammen von anderen Unternehmen und Teams. voteRanking {b:kontrolliert, prüft und garantiert sie nicht} und hat {b:keine Verbindung zu, kein Sponsoring durch und keine Billigung von} ihren Herstellern.",
          "Das Verbindungsfenster zeigt, welche du heute nutzen kannst. Wir können {b:jederzeit} eine Wallet hinzufügen, in Wartung nehmen oder entfernen. „In Wartung“ meint unsere Verbindung zu dieser Wallet, nicht ihren Dienst.",
          "Dein Passwort, dein geheimer Schlüssel, deine Wiederherstellungsphrase, deine Backups und alles, was du in deiner Wallet bestätigst, liegen in {b:deiner Verantwortung}. voteRanking wird dich {b:niemals} danach fragen, egal welche Wallet du nutzt.",
          "Jede Wallet hat eigene Nutzungsbedingungen und eine eigene Datenschutzerklärung. Lies sie, bevor du sie nutzt.",
          "Nutz ein Konto, das nur fürs Testnet angelegt ist. Prüf vor dem Signieren in deiner Wallet das Netzwerk und den Betrag.",
          "Namen und Logos der Wallets gehören ihren Inhabern. Sie erscheinen nur, damit du jede Wallet erkennst, nicht als Teil der Rankings.",
        ],
      },
      {
        titulo: "4. Deine Stimme, Schübe und Regeln",
        parrafos: [],
        puntos: [
          "Jede Wallet hat eine Stimme pro Ranking und pro Saison, genannt „Deine Stimme“. Über den Mindestbetrag und die Gebühr des Netzwerks selbst hinaus hat sie keinen Preis. Weitere Stimmen, genannt „Schübe“, kosten Drops gemäß der veröffentlichten Tabelle.",
          "Die Kostenregeln können sich zwischen den Saisons ändern; Änderungen werden angekündigt, bevor sie gelten.",
          "Schübe kosten den höheren von zwei Preisen: Der eine steigt mit jedem Schub deiner Wallet, der andere mit den Schüben, die der Kandidat in der Saison schon hat, egal von welcher Wallet. Die Skala wird festgelegt, wenn jede Saison beginnt.",
          "Fairplay: Viel aus der eigenen Wallet auszugeben ist erlaubt, zu einem Preis, der weiter steigt. Sich als viele Menschen auszugeben nicht: Verboten sind Wallet-Farmen, Bots, gefälschte Konten und Stimmen, die auf Wallets derselben Person oder Gruppe verteilt werden, ebenso Angriffe auf die Plattform und das Ausnutzen von Fehlern.",
          "Strafe dafür, sich als viele auszugeben: eine Verwarnung an jede beteiligte Wallet, danach der Ausschluss ohne zweite Chance. Ausgeschlossene Wallets verlieren ihre Stimmen und den Zugang zum Forum, werden öffentlich als sanktioniert markiert, und das Konto, das sie finanziert hat, kann auf die schwarze Liste kommen. Wenn du glaubst, dass eine Wallet irrtümlich markiert wurde, sag es uns über das {contacto:Kontaktformular}.",
        ],
      },
      {
        titulo: "5. Inhalte der Nutzer",
        parrafos: [],
        puntos: [
          "Was du veröffentlichst (Nominierungen, Namen, Kommentare im Forum, Bilder), muss die {politica:Inhaltsrichtlinie} einhalten.",
          "Du behältst deine Rechte an deinen Inhalten und räumst voteRanking eine nicht ausschließliche, unentgeltliche Lizenz ein, "
          + "sie auf der Plattform und bei ihrer nicht gewinnorientierten Verbreitung zu zeigen.",
          "Die Namen und Marken der Kandidaten gehören ihren Inhabern. Ihre Nennung in einem Ranking bedeutet weder eine Verbindung noch eine Unterstützung.",
        ],
      },
      {
        titulo: "5a. Keine Verbindung zu den Rechteinhabern",
        parrafos: [],
        puntos: [
          "voteRanking hat {b:keine Beziehung zu, kein Sponsoring durch und keine Billigung von} den Inhabern der Figuren, Werke, Marken oder Personen, die in den Rankings vorkommen.",
          "Die Rankings nennen die Kandidaten {b:nur als Text}, als Ausdruck der Meinung der Fans.",
          "{b:Offizielle Bilder und Logos} werden nur mit Lizenz des Rechteinhabers gezeigt.",
          "{b:Gespendete Kunst} wird nur unter der Spendenlizenz des Projekts gezeigt.",
          "{b:Fan-Art} wird immer als Fan-Art gezeigt, mit Nennung der Urheberin oder des Urhebers, und {b:niemals als offiziell}.",
        ],
      },
      {
        titulo: "6. Keine Verwahrung von Geldern",
        parrafos: [],
        puntos: [
          "voteRanking und seine Betreiber {b:verwahren, speichern, verwalten oder kontrollieren keine} Gelder, privaten Schlüssel, Wiederherstellungsphrasen oder Wallets der Nutzer.",
          "Alle Nutzer signieren ihre Transaktionen mit ihrer eigenen Wallet und sind allein dafür verantwortlich.",
          "voteRanking ist keine Bank, keine Börse, kein Wettanbieter, keine Anlageplattform und kein Anbieter von Dienstleistungen für virtuelle Vermögenswerte.",
        ],
      },
      {
        titulo: "7. Keine Gewährleistung",
        parrafos: [
          "voteRanking wird {b:„wie besehen“ und „je nach Verfügbarkeit“} angeboten, ohne ausdrückliche oder stillschweigende "
          + "Gewährleistung jeglicher Art, einschließlich der Funktionsfähigkeit, der Marktgängigkeit, der Eignung für einen bestimmten Zweck, "
          + "der Richtigkeit der Rankings, der Sicherheit oder der Fehlerfreiheit.",
        ],
        puntos: [],
      },
      {
        titulo: "8. Haftungsbeschränkung",
        parrafos: ["Im größten nach geltendem Recht zulässigen Umfang gilt:"],
        puntos: [
          "voteRanking, seine Betreiber, Mitwirkenden und Beitragenden {b:haften nicht} für direkte, indirekte, "
          + "beiläufige, besondere, Folge- oder Strafschäden und auch nicht für den Verlust von Geldern, Daten, Gewinnen oder Chancen, "
          + "die aus der Nutzung oder der Unmöglichkeit der Nutzung der Plattform entstehen.",
          "Dazu gehören Verluste durch Fehler der Nutzer, Ausfälle oder Änderungen des XRPL-Netzwerks, Wallets oder Dienste Dritter, "
          + "Cyberangriffe oder Softwarefehler.",
          "Kann eine Haftung nicht ausgeschlossen werden, ist sie auf den Betrag beschränkt, den der Nutzer in den letzten zwölf Monaten "
          + "zu voteRanking beigetragen hat, oder auf das gesetzlich zulässige Minimum.",
          "Die Nutzer verwenden die Plattform auf eigenes Risiko und verpflichten sich, voteRanking von Ansprüchen freizustellen, "
          + "die aus ihrer missbräuchlichen Nutzung entstehen.",
        ],
      },
      {
        titulo: "9. Änderungen",
        parrafos: ["Diese Bedingungen können sich {b:jederzeit} ändern. Die geltende Fassung und ihr Datum sind immer auf der Plattform veröffentlicht."],
        puntos: [],
      },
      {
        titulo: "10. Kontakt und anwendbares Recht",
        parrafos: [
          "Um dem Team zu schreiben, nutz das {contacto:Kontaktformular} der Seite.",
          "Noch festzulegen: verantwortliche Stelle, Kontakt-E-Mail, Gerichtsstand und anwendbares Recht.",
        ],
        puntos: [],
      },
    ],
    contenido: {
      titulo: "Inhalts- und Entfernungsrichtlinie",
      entrada: "Welche Inhalte auf voteRanking erlaubt sind und wie du die Entfernung von etwas beantragst.",
      secciones: [
        {
          titulo: "1. Was erlaubt ist",
          parrafos: [
            "voteRanking ist bei den Themen großzügig: Jede Community kann alles in ein Ranking bringen, so belanglos es auch sein mag. "
            + "Leidenschaftliche Debatten zwischen Fans sind erwünscht.",
          ],
          puntos: [],
        },
        {
          titulo: "1a. Namen, Bilder und Hinweis auf fehlende Verbindung",
          parrafos: ["voteRanking steht in keiner Beziehung zu den Inhabern der Figuren, Werke oder Marken, die in den Rankings genannt werden."],
          puntos: [
            "{b:Namen als Text:} erlaubt, um Meinungen zu äußern und zu vergleichen.",
            "{b:Offizielle Bilder und Logos:} nur mit Lizenz des Rechteinhabers.",
            "{b:Gespendete Kunst:} nur unter der Spendenlizenz des Projekts.",
            "{b:Fan-Art:} wird als Fan-Art gekennzeichnet, mit Nennung der Urheberin oder des Urhebers, und nie als offiziell dargestellt.",
            "Ein Kandidat ohne lizenziertes Bild wird mit seinem Namen und einem allgemeinen voteRanking-Design gezeigt.",
          ],
        },
        {
          titulo: "2. Was nicht erlaubt ist",
          parrafos: [],
          puntos: [
            "Rechtswidrige Inhalte oder Inhalte, die Gewalt, Hass oder Belästigung gegen Personen oder Gruppen fördern.",
            "Sexuelle Inhalte mit Beteiligung von Minderjährigen, ohne Ausnahme.",
            "Personenbezogene Daten Dritter ohne deren Einwilligung (Adressen, Telefonnummern, Dokumente).",
            "Rankings, die darauf angelegt sind, Privatpersonen zu demütigen oder an den Pranger zu stellen.",
            "Sich als Rechteinhaber ausgeben oder Fan-Art als offiziell darstellen.",
            "Spam, Betrug oder schädliche Links.",
          ],
        },
        {
          titulo: "3. Wie du die Entfernung von etwas beantragst",
          parrafos: ["Jede Person kann die Entfernung von Inhalten beantragen, insbesondere Inhaber von Urheber- oder Markenrechten:"],
          puntos: [
            "Bezeichne den Inhalt (Link oder Name des Rankings und des Kandidaten).",
            "Erkläre den Grund (Urheberrecht, Marke, Privatsphäre, Sonstiges).",
            "Wenn du Rechteinhaber bist, nenne das geschützte Werk und erkläre in gutem Glauben, dass die Nutzung nicht genehmigt ist.",
            "Schick den Antrag über das {contacto:Kontaktformular} der Seite, mit dem Grund {motivoRetiro}. "
            + "Nach dem Absenden bekommst du eine Vorgangsnummer auf dem Bildschirm: Bewahr sie auf.",
          ],
        },
        {
          titulo: "Nach dem Antrag",
          parrafos: [
            "voteRanking prüft den Antrag und blendet den Inhalt, falls begründet, auf der Plattform aus. Wer den Inhalt veröffentlicht hat, "
            + "kann darauf antworten. Stimmen und Einträge, die bereits auf XRPL geschrieben sind, sind unveränderlich; entfernt wird ihre Anzeige auf voteRanking.",
          ],
          puntos: [],
        },
        {
          titulo: "4. Moderation",
          parrafos: [
            "Jede Person veröffentlicht in ihrem eigenen Namen, nicht im Namen von voteRanking. Die Moderation verbindet Meldungen der Community mit der Prüfung durch das Team und verringert die Reichweite derer, die Hass verbreiten:",
          ],
          puntos: [
            "Erster bestätigter Verstoß: Der Beitrag wird eingeklappt und verliert seine Teilen-Karte.",
            "Zweiter: Neue Beiträge sehen nur die Person und das Team, bis das Team sie freigibt.",
            "Dritter: Die Person kann nicht mehr im Forum schreiben.",
            "Drohungen, persönliche Daten anderer Menschen und Darstellungen sexuellen Kindesmissbrauchs werden entfernt, sobald wir davon erfahren, und zählen als Verstoß.",
          ],
        },
      ],
    },
    // El sorteo de piezas únicas (docs/SORTEO.md): solo se muestra con el sorteo encendido.
    sorteo: {
      titulo: "Lucky Draw: Verlosungen einzigartiger Stücke",
      entrada: "So funktionieren die Verlosungen einzigartiger Stücke auf der Seite. Der Preis hat keinen wirtschaftlichen Wert, und die Teilnahme kostet nichts außer dem, was das Netzwerk selbst verlangt.",
      secciones: [
        {
          titulo: "S1. Was der Lucky Draw ist",
          parrafos: [
            "Der Lucky Draw ist eine Verlosung einzigartiger Stücke der Seite, der Treasures, unter den Fans, die abstimmen und teilnehmen möchten. "
            + "Er feiert das Mitmachen: {b:Niemand zahlt für die Teilnahme, und niemand gewinnt oder verliert Geld}.",
            "Anders als bei einem Ranking entscheidet hier das Glück. Es wird nichts eingesetzt, und was man gewinnt, hat keinen wirtschaftlichen Wert.",
          ],
          puntos: [],
        },
        {
          titulo: "S2. Der Preis hat keinen wirtschaftlichen Wert",
          parrafos: [],
          puntos: [
            "Der Preis ist ein {b:Treasure}: eine einzigartige Zeichnung mit eigener Melodie, die aus dem Hash entsteht, der die Gewinnerin oder den Gewinner bestimmt hat, und im eigenen Trove gezeigt wird.",
            "{b:Er hat keinen wirtschaftlichen Wert.} Er ist kein Geld, kein XRP, kein Token und kein NFT und gibt kein Recht auf Beteiligung, Ertrag oder Eigentum.",
            "{b:Er lässt sich weder übertragen noch verkaufen noch einlösen}, weder auf der Seite noch außerhalb. Er gehört der Wallet, die ihn gewonnen hat.",
            "voteRanking kann ein Treasure zurückziehen, wenn die Wallet, die es gewonnen hat, gesperrt wird, weil sie vorgab, viele Personen zu sein.",
          ],
        },
        {
          titulo: "S3. Die Teilnahme kostet nichts außer dem Netzwerk",
          parrafos: [],
          puntos: [
            "{b:voteRanking verlangt nichts} für die Teilnahme, und für Lose gibt es nichts zu kaufen.",
            "Zur Teilnahme signierst du in deiner Wallet eine Zahlung von {b:0.000001 XRP} (1 Drop) an das Projektkonto. Das ist das Minimum, das das Netzwerk zulässt, "
            + "um deine Teilnahme im Ledger festzuhalten, dazu kommt die Gebühr des Netzwerks. Es ist kein Preis und für alle gleich.",
            "Solange das Projekt im {b:Testnet} läuft, sind diese Zahlung und diese Gebühr Test-XRP ohne Wert.",
            "Lose entstehen daraus, dass du Themen folgst, und das kostet nichts: Derzeit bringen je 3 Wochen der Saison, in denen du einem Thema gefolgt bist, ein Los. "
            + "{b:Schübe bringen keine Lose}: Bezahlen verbessert dein Glück nicht.",
          ],
        },
        {
          titulo: "S4. Wer teilnimmt und welche Teilnahmen zählen",
          parrafos: [],
          puntos: [
            "Dabei ist nur, wer es selbst verlangt. Jede Verlosung braucht ihre eigene Signatur.",
            "{b:Es zählt nur eine Teilnahme, die aus einer Anfrage der Seite entsteht.} Eine Zahlung, die mit der Notiz der Verlosung direkt ans Netzwerk geht, nimmt nicht teil. "
            + "Sie wird weder gelöscht noch bestraft: Sie bleibt im Ledger und steht markiert in der Liste.",
            "Derzeit muss deine erste gezählte Stimme bei Listenschluss 7 Tage alt sein, und mit weniger als 5 Personen gibt es keine Verlosung; dann wird nichts auf die nächste übertragen.",
            "Wallets mit derselben Herkunft zählen als eine Person, und gesperrte Wallets nehmen nicht teil.",
            "Über die Seite nehmen nur Konten teil, die angegeben haben, 18 Jahre oder älter zu sein.",
          ],
        },
        {
          titulo: "S5. Wie bestimmt wird, wer gewinnt",
          parrafos: [],
          puntos: [
            "Es gibt jede Woche eine Verlosung und zu jedem Saisonschluss eine für jedes Thema und eine allgemeine. Jede Person kann pro Saison eine Wochenverlosung gewinnen.",
            "Beim Schluss der Teilnahmeliste veröffentlicht die Seite sie mit ihrem Hash. Wer gewinnt, ergibt sich aus dem Hash eines XRPL-Ledgers, den es "
            + "in diesem Moment noch nicht gibt, sodass {b:niemand, auch voteRanking nicht, ihn bestimmen kann}.",
            "Jeder kann mit dem, was veröffentlicht ist, nachrechnen.",
            "Wenn das Netzwerk den nötigen Ledger nicht mehr hat oder das Testnetz zurückgesetzt wird, entfällt diese Verlosung.",
          ],
        },
        {
          titulo: "S6. Was öffentlich bleibt",
          parrafos: [],
          puntos: [
            "Wenn du teilnimmst, stehen {b:deine Wallet, die Zahl der Wochen, in denen du Themen gefolgt bist, und deine Lose} in der öffentlichen Liste der Verlosung, und deine Teilnahme steht im Ledger, "
            + "der öffentlich und dauerhaft ist. Wenn du gewinnst, erscheint deine Wallet als Gewinnerin.",
            "{b:Für wen du gestimmt hast und welchen Themen du folgst, wird nicht veröffentlicht.} Wenn du deine Stimmen verbirgst, sagt dir die Seite das vor dem Signieren.",
            "Zu jedem Saisonschluss schreibt die Seite ein Protokoll mit dem Hash der Listen und der Ergebnisse in den Ledger.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Datenschutzhinweise",
    fecha: "Entwurf vom 2. Januar 2027.",
    descripcion:
      "Was voteRanking heute über dich speichert, was alle sehen können, wer sonst damit arbeitet und wie du es löschst. "
      + "Vorläufige Fassung.",
    entrada: "Das speichert die Seite heute, das können andere sehen, und so löschst du es.",
    dibujo: "Ein Vorhängeschloss, geschmückt mit einer langsam kreisenden Studentenblume, neben drei leuchtenden Kettenblöcken.",
    secciones: [
      {
        titulo: "1. Was alle im XRP Ledger sehen können",
        parrafos: [
          "Hier abzustimmen heißt, eine {b:Zahlung im XRP Ledger} zu senden, einem öffentlichen Netzwerk. Dadurch sind diese Daten {b:öffentlich und dauerhaft}:",
        ],
        puntos: [
          "Die Adresse deiner Wallet.",
          "Betrag, Datum und Notiz jeder Stimme: die Community, das Ranking und der Kandidat. Auch Unterstützungszahlungen sind dort öffentlich.",
          "voteRanking kann im Netzwerk nichts davon löschen oder verbergen.",
        ],
      },
      {
        titulo: "2. Was alle auf dieser Seite sehen können",
        parrafos: [],
        puntos: [
          "{b:Dein Spitzname, dein gezeichneter Avatar und deine Sprache}, falls dein Konto eine speichert. Der Avatar wird aus deiner Wallet-Adresse gezeichnet, wir speichern ihn nicht.",
          "{b:Was du im Jury-Raum schreibst}: deine Beiträge, Kommentare und Nominierungen, mit Datum und dem Favoriten, den du zeigen willst. "
          + "Sie sind mit deiner Wallet-Adresse verbunden. So kann jemand deinen Spitznamen mit deiner Adresse und deinen Stimmen zusammenbringen.",
          "{b:Deine Stimmen}. Die öffentlichen Daten dieser Seite sagen, welche Wallet-Adresse welche Stimme abgegeben hat, und wer deine kennt, kann nachsehen, wie sie abstimmt. In deinem Konto kannst du "
          + "Auf voteRanking verborgen einschalten, aber im XRP Ledger bleiben deine Stimmen sichtbar.",
          "{b:Das Fan-Ranking}, nur wenn du dabei sein willst: dein Spitzname, dein Avatar, dein Platz und deine Punkte, verbunden mit deiner Adresse. "
          + "Geld zählt nie. Du kannst jederzeit austreten, und wenn du deine Stimmen verbirgst, bist du auch nicht mehr dabei.",
          "{b:Was das Team entscheidet}. Das Moderationsprotokoll ist öffentlich, und daraus wird nichts gelöscht. Es sagt, was getan wurde und warum, "
          + "und kann die betroffene Wallet-Adresse zeigen. Es sagt nie, wer etwas gemeldet hat. Eine Wallet, die ausgeschlossen wurde, weil sie viele Personen vortäuscht, trägt ein öffentliches Zeichen.",
        ],
      },
      {
        titulo: "3. Was dein Konto speichert",
        parrafos: [
          "Für ein Konto musst du mindestens 13 sein, zum Bezahlen über diese Seite mindestens 18. Wir fragen einmal pro Saison nach deinem Alter und vertrauen deiner Antwort.",
          "Auf der Seite siehst nur du deine Themen, deine Bänder und deine Missionen. Die Menschen, die voteRanking betreiben, können die Datenbank lesen.",
          "Mit Fingerabdruck meinen wir hier einen Code, der aus anderen Daten berechnet wird, nichts von deinem Körper.",
        ],
        puntos: [
          "{b:Dein Konto}: deine Wallet-Adresse, dein Spitzname, deine Sprache, der Tag, an dem du es eröffnet hast, und deine letzte Anmeldung.",
          "{b:Deine Altersgruppe}: 13 bis 17 oder ab 18. Nie dein genaues Alter oder dein Geburtsdatum. Sie bleibt als privater Teil deines Fan-Profils mit deiner Wallet verknüpft, und die Seite zeigt sie sonst niemandem. "
          + "Wenn du sagst, dass du unter 13 bist, eröffnen wir kein Konto und speichern deine Antwort nicht.",
          "{b:Deine Themen}, bis zu drei, falls du welche auswählst.",
          "{b:Deine Bänder und deine Missionen}: die Reihenfolge, die du einem Ranking gibst, und die Stufen, Stempel und Siegel, die du verdient hast. Ein Band ist keine Stimme.",
          "{b:Wann du \"Ich bleibe bei …\" gesagt hast}: das Thema und der Tag, um deine Missionen und deine Lose zu zählen. Nur du siehst es, und es wird mit deinem Konto gelöscht.",
          "{b:Deine Reaktionen und die Nominierungen, die du unterstützt}. Andere sehen nur, wie viele es sind.",
          "{b:Die Meldungen, die du sendest}: was du gemeldet hast, der Grund und deine Notiz. Das Team liest sie, und die Seite zeigt nie, dass sie von dir kommen.",
          "{b:Deine Anmeldungen}: ein Fingerabdruck des Schlüssels jeder Sitzung und ihre Daten. Eine Sitzung dauert bis zu 30 Tage, ihr Eintrag bleibt aber, bis du dein Konto löschst. "
          + "Etwa einen Tag lang speichern wir auch einen Fingerabdruck des Belegs, den Xaman uns gibt, damit er nicht zweimal verwendet wird.",
          "{b:Deine Entscheidungen und mögliche Strafen}: ob du deine Stimmen verbirgst oder am Fan-Ranking teilnimmst, und Pausen, Verstöße oder Verwarnungen durch das Team.",
        ],
      },
      {
        titulo: "4. Was wir auch ohne Konto speichern",
        parrafos: [],
        puntos: [
          "{b:Eine Kopie der Stimmen}, aus dem XRP Ledger gelesen, auch von Zahlungen, die fehlgeschlagen sind. Wir brauchen sie zum Zählen, und sie hat noch kein Löschdatum.",
          "{b:Summen ohne Namen}. Wenn eine Saison endet, speichern wir, wie viele Stimmen und wie viele Wallets jeder Kandidat hatte. "
          + "Diese Summen sagen nicht, welche Wallets es waren, und wir behalten sie ohne Löschdatum.",
          "{b:Woher das erste Guthaben einer Wallet kam}. Das Team kann im XRP Ledger nachsehen, welches Konto jede Wallet, die abgestimmt hat, mit Guthaben versorgt hat, und die Antwort speichern. "
          + "So finden wir Leute, die viele Personen vortäuschen. Wallets mit Guthaben vom selben Konto können als eine Person zählen.",
          "{b:Was du in das Kontaktformular schreibst}: dein Name, deine E-Mail-Adresse, der Grund, die Nachricht, der Inhalt, auf den du hinweist, die Sprache der Seite und das Datum. "
          + "Nur das Team liest es. Wie lange wir es behalten, ist noch nicht festgelegt, und du kannst uns bitten, es zu löschen.",
          "{b:Ein Fingerabdruck, der sich jeden Tag ändert}. Wir berechnen ihn aus deiner Internetadresse, wenn du das Kontaktformular nutzt oder eine Übersetzung anforderst, "
          + "um zu begrenzen, wie viele jede Person sendet. Wir speichern den Fingerabdruck, nicht die Adresse. Nach höchstens zwei Tagen löschen wir das, womit er sich zurückverfolgen ließe.",
        ],
      },
      {
        titulo: "5. Besuche, nur wenn du zustimmst",
        parrafos: [
          "Wenn du der Messung zustimmst, zählen wir, welche Seiten du öffnest und wann du eine Wallet verbindest, eine Stimme beginnst, signierst oder abschließt (und an welchem Schritt sie scheitert), "
          + "kommentierst, schreibst, teilst oder eine Kontaktnachricht sendest. Wir speichern auch die Sprache der Seite und ob du über die Alpha-Einladung gekommen bist.",
          "Dein Browser wählt einen zufälligen Code, und wir speichern nur einen signierten Fingerabdruck davon, nie deine Internetadresse oder deine Wallet. "
          + "Wir nutzen keine fremden Analysedienste. Nach 90 Tagen wird alles gelöscht, und am Ende dieser Seite kannst du es jederzeit stoppen und löschen. "
          + "Wenn dein Browser Websites bittet, dich nicht zu verfolgen, zählen wir nichts.",
        ],
        puntos: [],
      },
      {
        titulo: "6. Was in deinem Browser bleibt",
        parrafos: [],
        puntos: [
          "{b:Bis zu zwei Cookies}: Einer hält deine Sitzung offen, der andere merkt sich ein Jahr lang die Sprache, die du gewählt hast. Keiner folgt dir auf andere Seiten.",
          "{b:Notizen, die in diesem Browser bleiben}: deine Einstellungen für Ton und Aussehen, die Favoriten, die du ohne Wallet auswählst, was du schon gesehen hast, ob hier eine Wallet verbunden war, "
          + "und deine Antwort zur Messung. Wenn du Xaman verbindest, bleibt auch der Anmeldebeleg von Xaman hier.",
          "{b:Wenn du eine andere Wallet als Xaman verbindest}: welche es ist und die Adresse deines Kontos, bis du dich abmeldest. Außerdem ein Vermerk, dass du zuletzt nicht mit Xaman hereingekommen bist, bis du es wieder tust.",
          "{b:Was du im Jury-Raum schreibst, bevor du es veröffentlichst}: der Text, der Titel und der gewählte Favorit, bis zu 7 Tage lang. Wir erhalten es erst, wenn du es veröffentlichst, und beim Veröffentlichen oder Verwerfen wird es gelöscht.",
          "{b:Eine Zahlung, die auf deine Signatur wartet}: deine Wallet-Adresse, der Betrag, die Uhrzeit, der Xaman-Link und bei einer Stimme das Ranking und der Kandidat. "
          + "So kannst du sie fortsetzen und zahlst nicht doppelt. Die Anfrage läuft in Xaman nach 10 Minuten ab. Die Notiz wird gelöscht, wenn die Zahlung bestätigt oder abgebrochen ist; "
          + "schließt du die Seite vorher, wird sie gelöscht, wenn du die Seite nach Ablauf der Anfrage wieder öffnest oder, falls du schon signiert hast, sobald deine Stimme zählt oder eine Stunde vergangen ist. "
          + "Wenn du dich abmeldest, dein Konto löschst oder mit einer anderen Wallet kommst, werden deine Adresse, das Ranking und der Kandidat sofort gelöscht; lässt sich die Anfrage noch signieren, bleiben nur ihre Nummer, der Betrag und die Uhrzeit, bis sie abläuft.",
          "{b:Wann du deine Sitzung zuletzt geöffnet hast}, um deinen anderen Tabs Bescheid zu geben.",
          "{b:Die Bänder, die du ohne Konto ordnest}. Wenn du dich anmeldest, können sie in dein Konto wandern.",
          "{b:Ein Vermerk für einen Tag}, falls wir kein Konto für dich eröffnen konnten. Er sagt nicht, warum.",
          "Du kannst alles davon löschen, indem du in deinem Browser die Daten dieser Seite löschst.",
        ],
      },
      {
        titulo: "7. Wer sonst mit deinen Daten arbeitet",
        parrafos: [],
        puntos: [
          "{b:Vercel, Render und Neon}. Vercel liefert die Seiten aus, Render betreibt den Server und Neon bewahrt die Datenbank auf. Server und Datenbank stehen in den USA. "
          + "Vercel und Render erhalten deine Internetadresse. Ihre technischen Protokolle können sie zusammen mit der Seite, der Suche oder der Wallet-Adresse einer Anfrage speichern. "
          + "Wie lange, hängt vom jeweiligen Anbieter ab, und wir haben keine Grenze festgelegt.",
          "{b:GitHub} bewahrt eine verschlüsselte Kopie der Datenbank auf, die wir jeden Tag machen. Jede Kopie wird nach 14 Tagen gelöscht.",
          "{b:Zusätzliche Kopien}. Vor großen Änderungen und Tests machen wir vollständige Kopien der Datenbank bei Neon. Sie haben noch kein Löschdatum. "
          + "Was du löschst, bleibt in diesen und in den täglichen Kopien, bis die jeweilige Kopie gelöscht wird.",
          "{b:Xaman}. Wenn du dich verbindest oder signierst, spricht dein Browser direkt mit Xaman. Xaman erhält deine Internetadresse und das, was du signieren wirst, "
          + "mit dem Ranking und dem Kandidaten, und sagt uns, welche Wallet signiert hat.",
          "{b:Die anderen Wallets}. Wenn du eine andere als Xaman verbindest, gibt dein Browser ihr direkt, was du signieren wirst, mit dem Ranking und dem Kandidaten. Öffnet diese Wallet ein Fenster auf ihrer eigenen Seite, erhält sie auch deine Internetadresse. Wir erhalten die Adresse deines Kontos und das, was du signiert hast, und wir sind es, die es an XRP Ledger senden.",
          "{b:Anthropic} übersetzt Beiträge im Jury-Raum, wenn jemand auf Übersetzen tippt, mit dem Modell Claude. Anthropic erhält nur den Text des Beitrags oder Titels, "
          + "nicht die Wallet der Person, die ihn geschrieben oder die Übersetzung angefordert hat. Wir speichern die Übersetzung, um sie der nächsten Person zu zeigen.",
          "{b:Soziale Netzwerke} erhalten nichts von dieser Seite, bis du zum Teilen auf ihren Knopf tippst.",
          "Jeder dieser Dienste und die Server des XRP Ledger haben eigene Datenschutzrichtlinien.",
        ],
      },
      {
        titulo: "8. Was wir nicht tun",
        parrafos: [],
        puntos: [
          "Wir fragen nicht nach deinem geheimen Schlüssel oder deiner Wiederherstellungsphrase.",
          "Wir verkaufen keine personenbezogenen Daten.",
          "Wir verknüpfen deine Wallet nicht mit deiner echten Identität, es sei denn, du machst das selbst öffentlich.",
          "Für ein Konto fragen wir nicht nach E-Mail-Adresse, Land, Geschlecht oder Standort, und wir erraten deine Themen nicht aus deinen Stimmen.",
        ],
      },
      {
        titulo: "9. Was du löschen kannst und was bleibt",
        parrafos: [],
        puntos: [
          "{b:Jederzeit} kannst du deine Themen, deine Sprache, deine Bänder und deine Reaktionen löschen. Du kannst auch deinen Spitznamen ändern oder löschen, dann bekommst du einen zufälligen.",
          "{b:Wenn du einen Beitrag zurückziehst}, löschen wir seinen Text, seine Reaktionen, den gezeigten Favoriten und seine gespeicherten Übersetzungen. "
          + "Es bleibt ein Vermerk, dass dort ein Beitrag stand, und auch der Titel eines Threads oder der Name einer Nominierung.",
          "{b:Wenn du dein Konto löschst}, löschen wir sofort Spitzname, Themen, Sprache, Bänder, Reaktionen, Missionen, Sitzungen und deinen Platz im Fan-Ranking. "
          + "Deine Altersgruppe wird 30 Tage nach deiner Angabe gelöscht. Waren deine Stimmen hier verborgen, sind sie es dann nicht mehr.",
          "{b:Was bleibt}: deine Stimmen, deine Beiträge und Kommentare ohne deinen Spitznamen und neben deiner gekürzten Adresse, "
          + "die Nominierungen, die du gemacht oder unterstützt hast, deine Meldungen und die Entscheidungen des Teams. Wenn du deine Beiträge nicht dalassen willst, zieh sie vorher zurück.",
          "{b:Beiträge, die das Team verbirgt}, werden aufbewahrt, damit sie geprüft werden können. Entfernt das Team einen Beitrag wegen einer Drohung, persönlicher Daten oder illegaler Inhalte, wird sein Text gelöscht.",
        ],
      },
      {
        titulo: "10. Deine Rechte und was noch fehlt",
        parrafos: [
          "Du kannst über das {contacto:Kontaktformular} der Seite, mit dem Grund {motivoDatos}, Auskunft über die Daten verlangen, die voteRanking "
          + "außerhalb der Blockchain speichert, sowie ihre Berichtigung oder Löschung. Nach dem Absenden bekommst du eine Vorgangsnummer auf dem Bildschirm.",
          "Noch festzulegen: wer für das Projekt verantwortlich ist, die Anschrift, eine Kontakt-E-Mail und die Rechte, die in jedem Land gelten.",
        ],
        puntos: [],
      },
    ],
  },
};
