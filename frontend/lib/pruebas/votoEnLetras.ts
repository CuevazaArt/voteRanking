// El arte del voto que Juan firmó el 28 de diciembre de 2026 con el QR en letras (best-fruit, Banana),
// tal como quedó escrito en la red, en una nota `voteRanking/art/v2`. Desde ese día el QR ya solo se
// escribe en bits (docs/QR_DEL_VOTO.md), pero lo escrito no se borra: las pruebas lo usan para cuidar
// que Trove lo siga enseñando.
export const VOTO_EN_LETRAS = [
  "          I voted for Banana",
  "       What is the best fruit?",
  "\\/".repeat(19),
  "",
  "                 █▀▀▀▀▀█  █▀ ▄ █▀▀▀▀▀█",
  "                 █ ███ █ ▀▄    █ ███ █",
  "                 █ ▀▀▀ █   ▀▀  █ ▀▀▀ █",
  "       =%        ▀▀▀▀▀▀▀ █ ▀▄▀ ▀▀▀▀▀▀▀",
  "BA    @@@[   NA  ██▀ █▀▀▀▀▄▀▀█▀▀▄▄▄█▄▄",
  "NABAN%@@@%ANABA   █  ▀▄▀▄▄▄█▀  █ ▄",
  ' ""==]@@@[==""     ▀▀  ▀▀▄▀ ▀▀█ ▄    █',
  "    ,NANABA      █▀▀▀▀▀█ █▄▀▄▀█   ▀▀▄",
  '  ,NA`"NA"BA,    █ ███ █ ▀▀▀▀█  ▀▀ ▀█',
  " .NA   NA  `BA   █ ▀▀▀ █ █   ▄▄ ▀ ▄ ▄█",
  "       N`        ▀▀▀▀▀▀▀ ▀▀ ▀  ▀▀ ▀  ▀",
  "",
  "\\/".repeat(19),
  "voteRanking.app  season 1  2026-12-28",
].join("\n");

/** Lo que el lector contesta sobre dónde está su QR: en el renglón 4, desde la letra 17. */
export const QR_DEL_VOTO_EN_LETRAS = { form: "letters", line: 4, col: 17, side: 21 } as const;
