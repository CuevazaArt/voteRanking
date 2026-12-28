# Las puertas: la página recogida

Construido el 28 de diciembre de 2026. Juan vio una muestra con lo que se podía recoger y eligió: **"Solo recoger"** (el botón de "siguiente paso" de esa muestra espera a que hayan votado 20 personas) y **"Plegar para todos"** (sin un ajuste aparte: todas las personas ven la página recogida). Su preocupación: "considero que esta llegando a ser abrumador la cantidad de interacciones que son posibles en la app".

La regla: **nada se borra y ninguna dirección deja de funcionar.** Lo que no es el paso principal de una pantalla espera detrás de una puerta con su nombre.

## 1. Qué es una puerta

`frontend/components/Puerta.tsx`: una sección con un `<details>` del navegador. El renglón entero se toca, mide al menos 60 px y lleva su nombre como título y una nota de qué hay adentro.

- **Con teclado y lector de pantalla** funciona sin nada nuestro: Enter o Espacio la abren, y el lector dice su nombre y si está abierta.
- **Sin JavaScript** también abre.
- **Para los buscadores**, lo que guarda viaja en la página, con sus enlaces. Dos cosas no caben así, porque son mesas vivas: el Gran Ranking deja su lista de categorías con enlaces, y la cinta es solo de quien la acomoda.
- **Con su dirección**: `#party`, `#my-ribbon` o la de algo que está adentro (`#historia-titulo`) la abren y bajan hasta ahí. Un enlace de la misma página, también (`lib/puertas.ts`).
- **Menos que cargar**: una puerta `perezosa` pide su código cuando el dedo se acerca. Las gráficas (ECharts) se piden hasta que están por verse (`components/Chart.tsx`).

## 2. Qué quedó a la vista y qué detrás de una puerta

| Pantalla | A la vista | Detrás de su puerta |
| --- | --- | --- |
| Portada | El teatro con su tema, el buscador, los ocho temas del frente y la bienvenida | `#more-topics`, `#tendencias`, `#grand-ranking`, `#pulse`, `#party`; el tamaño de la fiesta, bajo el teatro |
| Un tema | El tema, **la mesa para votar**, el podio, los comentarios y la conversación | `#my-ribbon` y `#charts` (las gráficas, los Empujones, el total histórico y las temporadas) |
| Después de votar | La fiesta, "Lo que sigue" (comentar, compartir, el siguiente tema) y su lugar en la cinta | "Sigue votando", con los otros temas, Trove y votar otra vez. En pantallas de 960 px o más viene abierta, al lado |
| El pie | Los avisos, Ayuda, Términos y Privacidad | Los demás enlaces del sitio |

`#charts` viene abierta cuando a eso se llegó: el total histórico, otra temporada, un tema por regiones o uno que no se puede votar.

Lo que se decidió antes sigue igual: la portada abre con un tema real, con teatro, fiesta y música, y con los ocho temas al frente; después de votar, el orden es comentar, compartir y siguiente tema.

## 3. El menú del celular

`frontend/components/Menu.tsx`. En menos de 720 px la cabecera es un renglón: el nombre, el sonido, la pausa, el engranaje de Ajustes ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)) y el botón del menú. Adentro van los seis enlaces, apoyar, el idioma, la cuenta y lo demás del sitio. Es un popover del navegador: abre sin JavaScript, se cierra con Escape, tocando fuera o al elegir, y devuelve el foco.

En la computadora no hay menú y la cabecera es la de siempre, medida igual en los seis idiomas de 720 a 1280 px.

Las hojas de la cuenta y de la edad, y los avisos al conectar, cuelgan de `<body>`: dentro de un menú cerrado no se verían.

## 4. Lo que se repetía y ya no

- **Compartir en cada fila** de la mesa: vive en la hoja de cada candidato, junto a la Sala del jurado, y arriba del tema.
- **Las redes después de votar**: "Compartir", en "Lo que sigue", abre las mismas, con la imagen ya preparada.
- El segundo "Cerrar" de la hoja al terminar (queda la ✕), "Ver los otros temas" bajo los del frente, y la fecha de cierre en la cabecera de un tema que se vota (la dice la mesa).

## 5. La cuenta

Lo que se puede tocar sin abrir nada, a 390 px, sin wallet, en el sitio construido con los 43 temas de la alpha:

| Pantalla | Antes | Después |
| --- | --- | --- |
| Portada | 183 | 46 |
| Un tema | 66 | 32 |
| Después de votar | 21 | 7 |
| Trove | 36 | 21 |
| Sala del jurado | 39 | 24 |
| La cabecera, en todas | 13 | 5 |

`frontend/navegador/puertas.test.ts` cuida estos números con los datos de ejemplo, además del teclado, las direcciones, la página sin JavaScript y WCAG 2.2 AA con las puertas cerradas y abiertas. **Antes de sumar algo que se toca a una pantalla, decide qué sale o detrás de qué puerta va.**
