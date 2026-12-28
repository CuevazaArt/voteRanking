"use client";

// La última red: cuando falla lo que envuelve a todas las páginas, no hay
// cabecera, estilos ni diccionario que usar. Por eso estos seis textos van
// aquí escritos, cortos, y la página se pinta sola. Dicen lo mismo que
// `fallo` en lib/i18n. Lo normal es que salga app/[lang]/error.tsx y no esta.
const TEXTOS: Record<string, { titulo: string; texto: string; otraVez: string }> = {
  en: { titulo: "We couldn't load this page", texto: "Something failed on our side. Votes aren't affected. Try again in a moment.", otraVez: "Try again" },
  es: { titulo: "No pudimos cargar esta página", texto: "Algo falló de nuestro lado. Los votos no se afectan. Intenta de nuevo en un momento.", otraVez: "Intentar de nuevo" },
  pt: { titulo: "Não conseguimos carregar esta página", texto: "Algo falhou do nosso lado. Os votos não são afetados. Tente de novo daqui a pouco.", otraVez: "Tentar de novo" },
  de: { titulo: "Diese Seite konnten wir nicht laden", texto: "Bei uns ist etwas schiefgegangen. Die Stimmen sind nicht betroffen. Versuch es gleich noch einmal.", otraVez: "Noch einmal versuchen" },
  ja: { titulo: "ページを読み込めませんでした", texto: "こちら側で問題が起きました。投票に影響はありません。少ししてからもう一度お試しください。", otraVez: "もう一度試す" },
  ko: { titulo: "페이지를 불러오지 못했어요", texto: "저희 쪽에서 문제가 생겼어요. 투표에는 영향이 없어요. 잠시 후 다시 시도해 주세요.", otraVez: "다시 시도" },
};

export default function FalloDeTodo() {
  // El idioma sale de la dirección (/es/…); con cualquier otra cosa, inglés.
  const pedido = typeof window === "undefined" ? "en" : window.location.pathname.split("/")[1] ?? "en";
  const idioma = pedido in TEXTOS ? pedido : "en";
  const t = TEXTOS[idioma];
  return (
    <html lang={idioma}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#1b1535", color: "#fff6e9", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: "34rem", padding: "24px" }}>
          <h1 style={{ fontSize: "1.8rem" }}>{t.titulo}</h1>
          <p role="alert" style={{ lineHeight: 1.5 }}>{t.texto}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ font: "inherit", fontWeight: 700, padding: "12px 20px", borderRadius: "999px", border: 0, background: "#ffb020", color: "#1b1535", cursor: "pointer" }}
          >
            {t.otraVez}
          </button>
        </main>
      </body>
    </html>
  );
}
