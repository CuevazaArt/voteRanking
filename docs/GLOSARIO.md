# Glosario: una palabra, un solo significado

> Juan cerró estas palabras el 24 de diciembre de 2026, en cinco decisiones. Valen para todo lo que lee un fan, en los seis idiomas. El inglés es la base.

## 1. Lo que se vota

| Palabra | En inglés | Qué significa | Ejemplo |
| --- | --- | --- | --- |
| Categoría | Category | Agrupa temas de un mismo asunto | Astronomía |
| Tema | Topic | La pregunta que se vota. Cada tema tiene su propio voto gratis por temporada | ¿Cuál es el planeta más fascinante? |
| Candidato | Candidate | Lo que compite en un tema. Puede competir en varios | Saturno |
| Ranking | Ranking | El orden que sale de contar los votos. Votar es el acto; el ranking es el resultado | Saturno primero, Júpiter segundo |
| Gran Ranking | Grand Ranking | El de la portada: ahí compiten las categorías | Astronomía contra Postres |
| Postulado | Proposal | Un candidato o un tema propuesto que todavía no se vota. Vive en el Jury Room y pasa a candidato o a tema tras la curaduría | Proponer a Plutón |

Votar por Astronomía en el Gran Ranking no es votar dentro de Astronomía. Son votaciones distintas.

## 2. Cómo se agrupa

| Palabra | En inglés | Qué significa | Ejemplo |
| --- | --- | --- | --- |
| Clase | Class | Grupo de candidatos de la misma naturaleza | Planetas, Metales |
| Familia | Family | Un tema con sus temas hermanos | El mejor lenguaje, el más elegante, el más veloz |
| Tema principal | Main | El que encabeza una familia. No se dice "overall" ni "general": suena a Gran Ranking | El mejor lenguaje |
| Dimensión | Dimension | La mirada de un tema hermano | Elegancia, velocidad |
| Región | Region | La parte de una familia que vota desde un idioma o un lugar | La región en español |
| Galaxia | Galaxy | El grupo más grande de contenido. Junta categorías y se ve en The Galaxy | Ciencia y el cosmos |
| Comunidad | Community | Solo la gente: los fans | |

## 3. Cómo se ordena

| Palabra | En inglés | Qué significa |
| --- | --- | --- |
| Orden | Order | Un acomodo según una regla. También el de tu cinta |
| Nivel | Tier | Un escalón de un orden, como el podio. En inglés, nunca "level" |
| Clasificar | Classify | Solo poner cada candidato en su clase. La tabla de posiciones se llama ranking |

**De uso interno**, sin mostrarse al fan: cohorte, división, vínculo. La etiqueta de un candidato (título, lema, imagen) se llama **ficha**.

## 4. En los seis idiomas

| en | es | pt | de | ja | ko |
| --- | --- | --- | --- | --- | --- |
| Category | Categoría | Categoria | Kategorie | カテゴリ | 카테고리 |
| Topic | Tema | Tema | Thema | テーマ | 주제 |
| Candidate | Candidato | Candidato | Kandidat | 候補 | 후보 |
| Ranking | Ranking | Ranking | Ranking | ランキング | 랭킹 |
| Grand Ranking | Gran Ranking | Grande Ranking | Großes Ranking | グランドランキング | 그랜드 랭킹 |
| Proposal | Postulado | Proposta | Vorschlag | 提案 | 제안 |
| Class | Clase | Classe | Klasse | クラス | 분류 |
| Family | Familia | Família | Familie | ファミリー | 패밀리 |
| Dimension | Dimensión | Dimensão | Dimension | 観点 | 부문 |
| Region | Región | Região | Region | 地域 | 지역 |
| Galaxy | Galaxia | Galáxia | Galaxie | 銀河 | 은하 |

Las palabras en japonés, coreano, portugués y alemán son borradores sin revisión nativa.

## 5. Las mismas cosas en el código

La base y el lector ya usan las palabras del glosario (migraciones 0036 y 0037): `/topics/<tema>`, `/jury-room/…`, `galaxy`, `category`, `topic` y `proposal` quieren decir en sus respuestas lo mismo que aquí. El código del sitio, sus direcciones y los documentos anteriores todavía usan otros nombres. Mientras el sitio cambia, el lector le traduce lo que pregunta y lo que contesta (`antes.py`):

| Lo que lee el fan | En el código y la base |
| --- | --- |
| Tema | tablas `topics`, `topic_candidates`, `topic_rounds` y `topic_presentations`; `t` en la nota del voto; `ranking` en el sitio |
| Categoría | nodo `category`; `topic` en la portada del sitio y "tema" en los documentos anteriores |
| Galaxia | nodo `galaxy`; `community` en el sitio; no va en la nota del voto ni en el tema: es la de su categoría (vista `topic_galaxies`) |
| Gran Ranking | `grand-ranking`, "ranking general" |
| Tema principal | `topics.main_topic_id`, `main`; `general` y `group` en el sitio |
| Postulado a candidato | tablas `proposals` y `proposal_supports`; `nomination` en el sitio |
| Postulado a tema | hilo `topic_proposal` |
| Ficha | `attrs.postulado`, `candidate_cards` |
| Gustos (Your interests) | `tastes`, que son galaxias |

Todo tema cuelga de una categoría (`topics.category_id`) y la base lo exige (migración 0034). Una categoría con temas siempre está en una galaxia; mudarla de galaxia es cambiar un lazo, y sus temas se van con ella. La única excepción es el Gran Ranking, que ordena a las categorías.

## 6. La prueba que lo cuida

`frontend/lib/i18n/glosario.test.ts` falla si vuelve una palabra vieja a un texto del sitio. Si un texto nuevo la necesita de verdad, se anota ahí con su razón.
