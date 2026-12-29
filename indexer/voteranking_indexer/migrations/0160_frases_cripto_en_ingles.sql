-- 0160: las frases cripto, en inglés en los seis idiomas.
--
-- Decisión del 29 de diciembre de 2026: en el tema de la frase más icónica del
-- mundo cripto, las frases se escriben como se dicen, en inglés, y cada idioma
-- conserva sus comillas. Sus descripciones siguen traducidas (docs/IDIOMAS.md).
--
-- Solo cambia las traducciones del catálogo, con los mismos textos que quedaron
-- en fundacion/traducciones. No toca candidatos, votos ni conteos. En una base
-- vacía no hace nada: el catálogo fundador entra después.

UPDATE translations AS t
   SET text = f.nuevo, updated_at = now()
  FROM (VALUES
    ('es', '“Few understand”',                '«Few understand»'),
    ('es', '“Not your keys, not your coins”', '«Not your keys, not your coins»'),
    ('es', '“To the moon”',                   '«To the moon»'),
    ('ja', '“Few understand”',                '「Few understand」'),
    ('ja', '“Not your keys, not your coins”', '「Not your keys, not your coins」'),
    ('ja', '“To the moon”',                   '「To the moon」')
  ) AS f (lang, original, nuevo)
 WHERE t.scope = 'catalog' AND t.lang = f.lang AND t.source_text = f.original;

-- El coreano y el portugués usan las comillas del original: sin traducción,
-- el sitio muestra el texto en inglés tal cual.
DELETE FROM translations
 WHERE scope = 'catalog'
   AND ((lang = 'ko' AND source_text IN ('“Few understand”', '“Not your keys, not your coins”', '“To the moon”'))
     OR (lang = 'pt' AND source_text = '“Few understand”'));

-- Lo que decía antes, por si hay que volver:
--   es  «Pocos entienden»; «Sin tus llaves, no son tus monedas»; «A la luna»
--   ja  「わかる人にはわかる」; 「自分の鍵でなければ、自分のコインではない」; 「To the moon（月まで）」
--   ko  “소수만 이해한다”; “네 키가 아니면 네 코인도 아니다”; “투 더 문”
--   pt  “Poucos entendem”
