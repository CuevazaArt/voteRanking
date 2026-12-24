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
    fecha: "Entwurf vom 22. Dezember 2026.",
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
          + "die kein Geld wert sind. Rankings, Diagramme und Forum kannst du ohne Wallet ansehen; die Wallet brauchst du nur zum Abstimmen.",
        ],
        puntos: [],
      },
      {
        titulo: "Xaman verbinden und abstimmen",
        parrafos: ["Die {guia:Wallet-Anleitung} erklärt alles Schritt für Schritt, von Anfang an. Kurz gesagt:"],
        puntos: [
          "Installier Xaman auf deinem Handy und leg ein neues Konto an, nur zum Spielen. Schalte den {b:Developer mode} ein und wechsle zu {b:XRPL Testnet}.",
          "Hol dir Test-XRP über Xaman oder beim {grifo:offiziellen Faucet}. Das ist kostenlos und kein Geld wert.",
          "Öffne ein Ranking auf voteRanking, tipp neben deinem Favoriten auf den Abstimmen-Knopf und verbinde Xaman: "
          + "Am Computer scannst du einen QR-Code; am Handy öffnet sich Xaman direkt von der Seite aus.",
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
          "{b:Meine Stimme taucht nicht auf.} Warte ein paar Sekunden und lade die Seite neu. Deine Stimmen findest du unter {misVotos:Meine Stimmen}.",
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
        parrafos: ["Diese Bedingungen können aktualisiert werden. Die geltende Fassung und ihr Datum sind immer auf der Plattform veröffentlicht."],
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
  },

  privacidad: {
    titulo: "Datenschutzhinweise",
    descripcion:
      "Welche Daten voteRanking verarbeitet, was auf dem XRP Ledger von Natur aus öffentlich ist und wie du Auskunft, "
      + "Berichtigung oder Löschung deiner Daten verlangen kannst. Vorläufige Fassung.",
    entrada:
      "Wer auf voteRanking abstimmt, hinterlässt eine öffentliche Spur auf der Blockchain. Hier steht, was öffentlich ist, "
      + "was wir speichern und was wir nicht tun.",
    dibujo: "Ein Vorhängeschloss, geschmückt mit einer langsam kreisenden Studentenblume, neben drei leuchtenden Kettenblöcken.",
    secciones: [
      {
        titulo: "1. Was von Natur aus öffentlich ist",
        parrafos: [
          "Auf voteRanking abzustimmen heißt, eine {b:Zahlung auf dem XRP Ledger} zu senden. Dadurch wird Folgendes für alle, die das Netzwerk abfragen, {b:öffentlich und dauerhaft}:",
        ],
        puntos: [
          "Die Adresse deiner Wallet.",
          "Betrag, Datum und Memo der Stimme (Community, Ranking und Kandidat).",
          "voteRanking kann diese Daten im Netzwerk weder löschen noch verbergen.",
        ],
      },
      {
        titulo: "2. Was voteRanking verarbeitet",
        parrafos: [],
        puntos: [
          "{b:Wallet-Adresse und Stimmen}, aus XRPL gelesen, um die Rankings und die Fan-Rangliste zu berechnen.",
          "{b:Daten, die du freiwillig angibst}, etwa einen Alias, deine Beteiligung im Forum oder die Nennung bei einer Spende.",
          "{b:Was du in das Kontaktformular schreibst}: deinen Namen, deine E-Mail-Adresse, den Grund und die Nachricht, mit Datum, damit wir dir antworten können. "
          + "Nur das Team liest es. Deine IP-Adresse wird nicht gespeichert, nur ein Fingerabdruck, der sich jeden Tag ändert und dazu dient, die Zahl der Nachrichten zu begrenzen. "
          + "Wie lange diese Nachrichten aufbewahrt werden, ist noch festzulegen.",
          "{b:Übersetzungen im Forum}: Wenn jemand bei einem Forumsbeitrag auf Übersetzen tippt, wird der Text dieses Beitrags an einen Anbieter "
          + "für maschinelle Übersetzung gesendet, und die Übersetzung wird gespeichert, um sie allen zu zeigen, die sie später anfordern. Um zu begrenzen, "
          + "wie viele Übersetzungen jede Besucherin und jeder Besucher anfordert, wird ein Fingerabdruck gespeichert, der sich jeden Tag ändert, nicht deine IP-Adresse. "
          + "Wenn du deinen Beitrag zurückziehst, werden auch seine gespeicherten Übersetzungen gelöscht.",
          "{b:Minimale technische Daten} für den Betrieb der Seite (zum Beispiel Serverprotokolle), so lange aufbewahrt wie nötig.",
          "{b:Meldungen mit einem Tippen}: Wenn du auf Melden tippst, speichern wir, was du gemeldet hast, die Seite, die Uhrzeit und die Sprache der Seite. Ist dein Konto offen, "
          + "speichern wir auch deine Wallet; sonst einen Fingerabdruck, der sich jeden Tag ändert, nie deine IP-Adresse. Nur das Team sieht das. "
          + "Nach 30 Tagen wird es gelöscht; diese Frist muss noch anwaltlich geprüft werden.",
          "{b:Besuche, nur wenn du zustimmst}: Wenn du der Messung im Hinweis der Website zustimmst, zählen wir, welche Seiten du öffnest und wann du eine Wallet verbindest, eine Stimme beginnst, signierst oder abschließt (und an welchem Schritt eine Stimme scheitert), kommentierst, teilst oder eine Kontaktnachricht sendest, zusammen mit der Sprache der Seite und ob du über die Alpha-Einladung gekommen bist. Dein Browser wählt einen zufälligen Code, und wir speichern nur einen signierten Fingerabdruck davon, niemals deine Internetadresse. Wir nutzen keine fremden Analysedienste. Nach 90 Tagen wird es gelöscht, und du kannst es auf dieser Seite jederzeit stoppen und löschen. Wenn dein Browser Websites bittet, dich nicht zu verfolgen, zählen wir nichts.",
        ],
      },
      {
        titulo: "3. Was wir nicht tun",
        parrafos: [],
        puntos: [
          "Wir fragen nicht nach deinem geheimen Schlüssel oder deiner Wiederherstellungsphrase.",
          "Wir verkaufen keine personenbezogenen Daten.",
          "Wir verknüpfen deine Wallet nicht mit deiner echten Identität, es sei denn, du machst das selbst öffentlich.",
        ],
      },
      {
        titulo: "4. Dienste Dritter",
        parrafos: [
          "Die Wallets (zum Beispiel Xaman) und die Knoten von XRPL haben eigene Datenschutzrichtlinien.",
          "Die maschinelle Übersetzung übernimmt Anthropic (Modell Claude). Anthropic erhält nur den Text des Beitrags oder Titels, dessen Übersetzung "
          + "angefordert wird, ohne die Wallet der Person, die ihn geschrieben hat, oder der Person, die die Übersetzung anfordert. Anthropic hat eine eigene Datenschutzrichtlinie. "
          + "Offen: mit einer Anwältin oder einem Anwalt die Datennutzungsbedingungen des Anbieters prüfen und klären, ob neben dem Knopf ein Hinweis nötig ist.",
        ],
        puntos: [],
      },
      {
        titulo: "5. Deine Rechte",
        parrafos: [
          "Du kannst über das {contacto:Kontaktformular} der Seite, mit dem Grund {motivoDatos}, Auskunft über die Daten verlangen, die voteRanking "
          + "außerhalb der Blockchain speichert, sowie ihre Berichtigung oder Löschung. Nach dem Absenden bekommst du eine Vorgangsnummer auf dem Bildschirm.",
          "Noch festzulegen: die Kontakt-E-Mail, sobald das Projekt eine Domain hat, und die Rechte, die je nach Rechtsordnung gelten.",
        ],
        puntos: [],
      },
    ],
  },
};
