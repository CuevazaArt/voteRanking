# Catálogos fundadores

> Versión 0, 14 de diciembre de 2026. Estructura, títulos oficiales, lemas y textos alternativos. Los textos se escribieron al final, con Fable, como pidió Juan, y esperan su revisión.

Dos catálogos precurados por el staff para arrancar la alpha con temas sin protección intelectual (idea de Juan del 14 de diciembre: empezar con elementos y conceptos libres mientras se arma el marco para la cultura pop).

Los archivos viven dentro del lector, en `indexer/voteranking_indexer/fundacion/`, porque Render solo publica la carpeta `indexer`. **Una base vacía se llena sola:** al arrancar, el lector carga ahí el Gran Ranking (`gran-ranking.json`), los dos catálogos y sus traducciones (`catalog.found`). Si la base ya tiene algo, no toca nada.

| Catálogo | Archivo | Para quién | Galaxias | Temas | Candidatos |
|---|---|---|---|---|---|
| Cripto y código | `fundacion/cripto-y-codigo.json` | Programadores, desarrolladores y la comunidad cripto | lenguajes, oficio-dev, ideas-de-cadena, historia-de-la-computacion | 20 | 116 |
| Opinión general | `fundacion/opinion-general.json` | Todo público | ciencia, naturaleza, sabores, formas-y-colores, cultura-clasica, vida-cotidiana | 22 | 160 |

## 1. Cripto y código

- **Lenguajes:** "¿Cuál es el mejor lenguaje?" con 18 lenguajes y cuatro dimensiones hermanas (más elegante, más veloz, más legible, más temido). Sus cinco temas cuelgan de la categoría Programming languages, dentro de la galaxia Languages. Los lenguajes están en cinco clases (de sistemas, de la web, funcionales, de propósito general, de contratos) y "familia C" es un tipo dentro de los de sistemas. Los veteranos son una cohorte de uso interno; Fortran y COBOL, que solo estaban ahí, cuelgan directo de la categoría. Decidido por Juan el 24 de diciembre de 2026.
- **Oficio dev:** mejor editor, mejor sistema operativo, mejor control de versiones, tabuladores o espacios, el bug más temible, mejor método de depuración, la bebida del programador, la frase más temida.
- **Ideas de cadena:** la idea criptográfica más elegante, el mejor mecanismo de consenso, la expresión cripto más icónica, la peor pesadilla cripto.
- **Historia de la computación:** la máquina más legendaria, el algoritmo más bello, la estructura de datos favorita.

**Fuera a propósito:** monedas, tokens, proyectos y empresas cripto. Votar por ellos se puede leer como recomendación de inversión, y XRPL es la red donde se vota. Tampoco hay personas vivas.

## 2. Opinión general

- **Ciencia:** el elemento más fascinante, el planeta más fascinante, la figura del cielo más bella.
- **Naturaleza:** "¿Cuál es el animal más asombroso?" con dimensiones de inteligencia y belleza, el árbol más majestuoso, la flor más bella.
- **Sabores:** el platillo más emblemático, el mejor postre, la fruta favorita.
- **Formas y colores:** el color más bello, la figura más perfecta, el número más fascinante.
- **Cultura clásica:** el ser mitológico más poderoso, la maravilla del mundo antiguo, el sitio arqueológico más impresionante, la obra literaria clásica, la obra musical clásica (solo compositores muertos hace más de cien años).
- **Vida cotidiana:** el sonido más bonito, la mejor estación del año, el mejor día de la semana.

## 3. Avisos para el staff

Un candidato con avisos queda en `borrador` hasta que el staff los resuelva.

| Aviso | Cuántos | Qué revisar |
|---|---|---|
| `marca-por-revisar` | 28, todos en cripto y código | Nombres que también son marcas: Rust, Go, Zig, Python, JavaScript, TypeScript, PHP, Java, C#, Haskell, Elixir, Solidity, Vim, Neovim, Emacs, Nano, Helix, Visual Studio Code, Linux, FreeBSD, OpenBSD, macOS, Windows, Plan 9, Git, Mercurial, Subversion, Fossil. Propuesta: solo el nombre en texto, nunca logotipo ni mascota, con el aviso de no afiliación |
| `cultura-viva` | 12 | Ceiba, Cempasúchil, Pan de muerto, Quetzalcóatl, Nahual, Teotihuacan, Chichén Itzá, Palenque, Monte Albán, Machu Picchu, Angkor Wat, Popol Vuh. Son patrimonio de pueblos vivos: lema e imagen con respeto, sin caricatura |
| `imagen-por-revisar` | 8 | Sitios arqueológicos: la reproducción comercial de su imagen puede tener reglas propias del país; confirmar con el abogado antes de dibujarlos |
| `obra-de-dominio-publico` | 16 | Obras literarias y musicales: confirmar que la obra (y la traducción o grabación que se use) está en dominio público en México |

## 4. Cómo se relacionan con el ciclo del foro

[FORO_Y_CICLO.md](FORO_Y_CICLO.md) dice que la primera ronda de cada tema es la **ronda fundadora**: 14 días para proponer y 7 para curar. En un tema de catálogo esa ronda ya la hizo el staff:

- La lista viene curada: no hay deliberación ni prevoto (palabras de Juan).
- Cada tema llega con `"status": "voting"` y la marca `ronda_fundadora` (origen `catalogo-precurado`, curada por el staff, sin deliberación, 0 votos iniciales).
- Todos los candidatos entran al empezar la temporada 1 (1 de diciembre de 2026) y empiezan en 0 votos.
- Desde la temporada 2, cada tema abre sus rondas de miembros nuevos como cualquier otro: la comunidad propone y cura, y por ahora el staff tiene la última palabra.

Hoy el cargador guarda la estructura pero no anota la ronda 1; la propuesta está en [POSTULADO_TIPO.md](POSTULADO_TIPO.md), sección 6.

## 5. Formato y comandos

Cada archivo es un catálogo normal de `catalog.load` (`node_kinds`, `edge_types`, `nodes`, `edges`, `topics`) con claves extra: `presentacion` (preset de animación y timbre de cada tema, que se guarda con historia en `topic_presentations`), y `_catalogo` (nombre y versión) y `ronda_fundadora`, que el cargador hoy ignora. El candidato va en `attrs.postulado` de cada nodo y al cargarse pasa a `candidate_cards`, con historia ([POSTULADO_TIPO.md](POSTULADO_TIPO.md)).

```
cd indexer
python -m voteranking_indexer check voteranking_indexer/fundacion/*.json
python -m voteranking_indexer seed voteranking_indexer/fundacion/cripto-y-codigo.json   # necesita DATABASE_URL
python -m voteranking_indexer traducciones cargar voteranking_indexer/fundacion/traducciones/es.json
```

Los catálogos están escritos en inglés, el idioma base del sitio (`docs/TRADUCCION.md`). Sus traducciones están en `fundacion/traducciones/`, un archivo por idioma.

Las pruebas en `indexer/tests/test_catalogos.py` revisan los dos catálogos, que no choquen entre sí ni con el catálogo de ejemplo, que cada candidato tenga lugar en el glosario, y que se carguen en PostgreSQL con 0 votos.

## 6. Los textos oficiales

Escritos el 14 de diciembre de 2026. En cada candidato, `"textos": "listos"` quiere decir que ya tiene título, lema y texto alternativo; el estado sigue en `borrador` hasta la revisión del staff.

- **Título (hasta 48 caracteres):** el nombre llano, como se busca y se dice. Casi todos los títulos de trabajo quedaron como oficiales. Cambios: "Mercurio (elemento)" y "Mercurio (planeta)", para distinguirlos como pide el reglamento; las obras musicales llevan a su autor ("Novena Sinfonía, de Beethoven"); los mecanismos de consenso llevan artículo, igual que las ideas criptográficas ("La prueba de trabajo"); y "Pagar más de comisión que de envío".
- **Lema (hasta 140 caracteres; el más largo tiene 109):** una o dos frases originales que dicen qué es el candidato y por qué merece un voto. No cita textos ajenos ni letras de obras.
- **Marcas:** el lema habla del carácter de la herramienta, sin lemas comerciales ni afirmaciones de afiliación. El texto alternativo describe un objeto o una escena, nunca el logotipo ni la mascota.
- **Cultura viva:** lemas descriptivos y respetuosos, que nombran al pueblo o la tradición de origen (Ceiba, Quetzalcóatl, Nahual, Popol Vuh). El tema se titula "¿Cuál es el ser mitológico más poderoso?", porque incluye una deidad; su slug no cambió.
- **Ideas de cadena:** ningún lema recomienda comprar, vender ni guardar nada; el tema de consenso pide votar por la idea, no por una red ni por una moneda.
- **Texto alternativo:** describe en una frase la imagen que se va a dibujar, y sirve de guía para quien la dibuje. Se ajusta cuando exista el archivo.
- **Texto de cada tema:** la pregunta oficial en `title` y una presentación de una o dos frases en `description`, que invita a votar.

## 7. Pendientes

- **Revisión de los textos [Decide Juan]:** los títulos, los lemas y los textos alternativos ya están escritos (sección 6). Todos los candidatos siguen en `borrador` hasta que el staff los apruebe y resuelva sus avisos.
- **Imágenes:** cada candidato describe la imagen que necesita; todas propias o de dominio público.
- **Orden inicial con todo en 0 [Decide Juan]:** si todos empiezan en 0, el primero de la lista tiene ventaja. Sugiero orden al azar en cada visita, o alfabético.
- **Catálogo de ejemplo en la alpha:** apagado. `catalogo_ejemplo.json` es solo para probar en local. Hasta el 28 de diciembre de 2026 traía personajes de obras ajenas y personas reales; desde entonces trae figuras de mitos y leyendas de dominio público (Merlin, Circe, Grendel…). Juan lo apagó en el panel de Render el 17 de diciembre de 2026, pero `render.yaml` todavía decía `VR_SEED_EXAMPLE="1"` y el 24 volvió a cargarse al cambiar ese archivo. Ahora dice `"0"` y una prueba lo cuida (`indexer/tests/test_deploy.py`).
- **Cuál tema estrena:** sigue abierto en el chat principal.
