# Seguir un tema

> Escrito el 27 de diciembre de 2026. Es la medida con la que crecen las piezas de [MISIONES.md](MISIONES.md) y con la que se ganan los boletos del [Lucky Draw](SORTEO.md), que sigue apagado.

Los premios contaban votos en muchos temas. Con ocho temas al frente eso ya no funciona: terminar la primera pieza pedía 41 votos y un boleto pedía 10. Juan pidió que premiaran **"Seguir y participar"**, y eligió cuatro cosas:

| Qué | Su elección |
| --- | --- |
| Cómo dice el fan que sigue en un tema sin votar otra vez | "Con un toque" |
| Cuántos temas hacen crecer las piezas en una semana | "Tres por semana" |
| Cuánto cuesta un boleto | "Cada tres semanas" |
| Los Boosts en las piezas | "Ya no suman" |

## Qué cuenta

Una semana va de lunes a domingo, en UTC. Un tema cuenta esa semana si el fan hizo ahí **una** de estas cosas:

- votó o movió su voto propio (un Boost no cuenta);
- tocó **"Sigo con…"**;
- escribió un mensaje que sigue a la vista. Postular un candidato abre su hilo con un mensaje, así que también cuenta.

Abrir la página no cuenta. Hacer varias cosas en la misma semana cuenta una vez. Faltar no quita nada: no es una racha.

- **Para las piezas** cuentan los primeros tres temas de cada semana.
- **Para los boletos** cuenta la semana, con uno o con tres temas. Cada tres semanas de la temporada en curso dan un boleto.

## El toque

Quien ya votó en un tema y vuelve otra semana ve, arriba de la mesa de voto, qué cambió desde su última vez: si su favorito subió o bajó, a quién le llegaron más votos y cuántos mensajes nuevos hay. Todo eso ya era público. Debajo tiene tres salidas: "Sigo con X", "Cambiar mi voto" y "Tengo algo que decir". El mismo botón está en cada tema de Trove.

- **No se firma, no cuesta y no es un voto.** No mueve ninguna tabla.
- **Pide tener un voto propio vigente en el tema.** Sin él, contesta `no_vote_here`.
- **Se anota solo si suma.** Si el tema ya cuenta esa semana, o si ya lleva sus tres, no se guarda nada (`week_full`).
- **Lo que evita y lo que no.** Tocar sin leer es posible: nadie puede saber si alguien leyó. Por eso rinde poco (tres temas por semana, dos piezas por semana, un boleto cada tres) y las cuentas repetidas siguen contando como una persona en el sorteo.

## Lo que se guarda y quién lo ve

La tabla `fan_follows` (migración 0110) guarda la cuenta, el tema, la semana y el **día** del toque, sin la hora. El día hace falta para saber cuál de los temas fue primero y qué había cambiado desde entonces.

- Lo ve solo su dueño, con su sesión.
- Se borra con la cuenta.
- **No sale en ninguna respuesta pública**, porque diría en qué temas votó alguien que oculta sus votos ([VOTO_OCULTO.md](VOTO_OCULTO.md)). Una prueba recorre las rutas públicas buscándolo.
- De un sorteo se publica cuántas semanas lleva cada wallet que entra, nunca en qué temas.
- El ranking de fans es público y **no lo lee**: su medida "Steady" cuenta lo mismo que antes ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)).

## Dónde está

- **Lector:** `follows.py` (qué cuenta, el toque y las novedades), `missions.py`, `draws.py`. Rutas `GET` y `POST /jury-room/account/follows`; `GET /jury-room/account/votes` dice además `followed` en cada tema y cómo va la semana.
- **Sitio:** `components/SeguirTema.tsx` (la tarjeta del tema y el botón de Trove) y `lib/seguir.ts`.
- **Pruebas:** `tests/test_seguir.py`, `lib/seguir.test.ts` y `navegador-cuenta/seguir.test.ts`, que saca las capturas.

## Lo que falta decidir

- Si el toque debe sumar a "Steady" en el ranking de fans. Hoy no, para no mover a nadie de lugar ni hacer público un dato privado.
- Aprobar un **tema** propuesto no queda registrado en ninguna parte, así que "Diseñar" solo cuenta candidatos aprobados.
