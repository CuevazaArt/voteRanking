// Todos los textos de la web en japonés (ja-JP). Es un BORRADOR: tuvo una pasada
// de pulido el 15 de diciembre de 2026, pero todavía no lo ha revisado una
// persona nativa. Misma forma que es.ts, que es el origen.
//
// La voz: です・ます amable y cercana, frases cortas, botones que dicen lo que
// pasa al tocarlos. El japonés no tiene plurales: los números llevan contador
// pegado (1票, 3位, 2日) y las frases van sin espacios entre sí.
//
// Palabras fijas: wallet = ウォレット, voto = 票 / 投票, postular = ノミネート,
// postulado = 候補, curación = 審査, temporada = シーズン, ronda = ラウンド,
// hilo = スレッド, práctica = 練習モード, fiesta = お祝い, despedida = お別れ,
// huella = ハッシュ, dimensión = 観点, portada = ホーム. Quien compite en un
// ranking es siempre 候補 (nunca メンバー). El lector de la cadena no se nombra
// en los textos al público: se dice 集計 (el conteo) o チェーン (la cadena).
import type { Textos } from "./es.ts";

const LOCALIDAD = "ja-JP";
const numero = (n: number) => n.toLocaleString(LOCALIDAD);
/** Número y contador, pegados: "3票", "2日". */
const cuenta = (n: number, contador: string) => `${numero(n)}${contador}`;
const votos = (n: number) => cuenta(n, "票");
const lugar = (n: number) => `${n}位`;
const dias = (n: number) => cuenta(n, "日");
const horas = (n: number) => cuenta(n, "時間");
const minutos = (n: number) => cuenta(n, "分");
const segundos = (n: number) => cuenta(n, "秒");
const SITIO = {
  nombre: "voteRanking",
  lema: "終わらない授賞式",
  /** El título de la pestaña del navegador en la portada. */
  titulo: "voteRanking：終わらない授賞式",
  descripcion:
    "ファンの投票で決まるランキング。ずっと公開されていて、誰でも参加できます。"
    + "好きなものの順位を選びましょう。1票1票がXRPLに記録されます。",
};

export const JA: Textos = {
  localidad: LOCALIDAD,

  sitio: SITIO,

  comun: {
    numero,
    votos,
    /** Lo que sigue a un número que se anima aparte: "12" + "票". */
    unidadDeVotos: (_n: number): string => "票",
    lugar,
    lugarLargo: (n: number) => lugar(n),
    rankings: (n: number) => `ランキング${cuenta(n, "件")}`,
    cargando: "読み込み中…",
    punto: " · ",
  },

  tiempo: {
    dias,
    horas,
    minutos,
    segundos,
    menosDeUnMinuto: "1分未満",
    menosDeUnDia: "1日未満",
    haceUnMomento: "たった今",
    haceMinutos: (n: number) => `${minutos(n)}前`,
    haceHoras: (n: number) => `${horas(n)}前`,
    ayer: "昨日",
    /** La fecha llega ya escrita ("2027年1月3日") y en japonés va sola. */
    elDia: (fecha: string) => `${fecha}`,
    rango: (inicio: string, fin: string) => `${inicio}〜${fin}`,
    sinFin: (inicio: string) => `${inicio}から（終了日は未定）`,
    utc: (fecha: string, local: string | null) => (local ? `${fecha}（UTC、現地時間: ${local}）` : `${fecha}（UTC）`),
  },

  cabecera: {
    saltar: "本文へスキップ",
    inicio: "voteRankingのホーム",
    principal: "メインメニュー",
    navegacion: {
      tendencias: "トレンド",
      rankings: "ランキング",
      red: "ネットワーク",
      buscar: "検索",
      foro: "フォーラム",
      guia: "ウォレットガイド",
    },
    sonido: "サウンド",
    ambiente: "サウンドとアニメーション",
    encenderSonido: "サウンドをオンにする",
    apagarSonido: "サウンドをオフにする",
    sonidoEncendido: "サウンド オン",
    sonidoApagado: "サウンド オフ",
    animaciones: "アニメーション",
    pausarAnimaciones: "アニメーションを一時停止",
    reanudarAnimaciones: "アニメーションを再開",
    animacionesEnPausa: "アニメーション停止中",
    animacionesEnMarcha: "アニメーション再生中",
  },

  idioma: {
    boton: "言語",
    elegir: "言語を選ぶ",
    actual: "現在の言語",
  },

  pie: {
    prototipoFuerte: "実験的なプロトタイプです。XRPLのTestnetでのみ動いています。",
    prototipo: "本物のお金は使いません。現状のまま、無保証で提供しています。勧誘、賭け、投資のいずれでもありません。",
    marcas:
      "voteRankingは、ランキングに登場するキャラクター・作品・ブランドの権利者とは関係ありません。"
      + "名前はファンの意見としてのみ使っています。公式画像はライセンスがある場合だけ、"
      + "ファンアートは必ずファンアートとして扱います。",
    identidad: "voteRankingの見た目と音",
    contacto: "お問い合わせ",
  },

  indicativos: {
    titulo: "voteRankingが動いている場所",
    estados: { prueba: "テストネットワーク（Testnet）で稼働中", proximamente: "近日対応" },
    xrpl: "{nombre}の上で動いています",
    xamanActivo: "投票の署名は{nombre}で行います",
    xamanPendiente: "{nombre}での署名",
    aviso:
      "名称とロゴはそれぞれのプロジェクトのもので、voteRankingがどこで動いているかを示すためだけに"
      + "掲載しています。スポンサー、提携、所属の関係はありません。",
    emblemaXrp: {
      alt: "XRPの文字が入ったvoteRankingのエンブレム",
      nota: "XRPの文字が入ったエンブレムはvoteRanking独自の絵で、XRPのシンボルではありません。",
    },
  },

  noEncontrado: {
    titulo: "ページが見つかりません",
    texto: "そのランキングがまだないか、アドレスが間違っているのかもしれません。こちらから探せます：",
    volver: "ホームに戻る",
  },

  portada: {
    inicio: {
      titulo: SITIO.lema,
      entrada:
        "ここでは、決めるのはあなたです。好きなものの順位に投票しましょう。1票1票がブロックチェーンに刻まれ、"
        + "誰でも見られます。見てまわるだけならウォレットは不要。必要なのは投票するときだけです。",
    },

    /** `faltan` son los días que faltan (0 = cierra hoy); `cierre` llega ya escrito ("2027年2月28日"). */
    temporada: (temporada: number, cierre: string, faltan: number) => {
      if (faltan <= 0) return `シーズン${temporada}は今日で終了です。投票できるのは今日までです。`;
      return `シーズン${temporada}開催中、${cierre}まで。投票できるのはあと${dias(faltan)}です。`;
    },

    granRanking: {
      tituloDeRespaldo: "グランドランキング",
      resumen:
        "このリストのテーマは、それぞれがひとつのランキングです。いちばん大事だと思うテーマに投票しましょう。"
        + "1位で終えたテーマがシーズンの優勝です。",
      total: (n: number, temporada: number | null | undefined) =>
        temporada ? `シーズン${temporada}で${votos(n)}` : votos(n),
      lider: "{ranking}の1位は{lider}",
      sinVotos: "{ranking}はまだ0票",
      fiesta: {
        finDeTemporada: "シーズンが終了しました",
        nuevoLider: (nombre: string) => `${nombre}が1位になりました`,
        hito: (n: number) => `グランドランキングが${votos(n)}に到達しました`,
        subio: (nombre: string, puesto: number) => `${nombre}が${lugar(puesto)}に上がりました`,
        racha: "グランドランキングに投票ラッシュ",
      },
    },

    despedida: {
      titulo: "お別れ",
      resumen: "グランドランキングとお別れしたテーマです。1票1票、ありがとうございました。",
      /** Lo que falta, con las dos medidas más grandes, pegadas: "2日5時間". */
      cuentaAtras: (d: number, h: number, m: number, s: number) => {
        const partes = [[d, dias], [h, horas], [m, minutos], [s, segundos]] as const;
        const desde = partes.findIndex(([n]) => n > 0);
        if (desde < 0) return "いまお別れです";
        const dichas = partes.slice(desde, desde + 2).filter(([n]) => n > 0).map(([n, decir]) => decir(n));
        return `お別れまであと${dichas.join("")}`;
      },
      porQue: "このテーマのランキングはすべてアーカイブされました。テーマへの投票は、まだできます。",
      adios: (nombre: string) => `またね、${nombre}`,
      cierre: (puesto: number | null, n: number) =>
        puesto ? `${lugar(puesto)}、${votos(n)}でお別れしました。` : `${votos(n)}でお別れしました。`,
      aviso: (nombres: string[]) =>
        nombres.length === 1
          ? `${nombres[0]}がグランドランキングとお別れしました。`
          : `${nombres.join("、")}がグランドランキングとお別れしました。`,
    },

    tendencias: {
      titulo: "今週のトレンド",
      resumen: "いま動きの大きいランキングです。最近の票と、投票したファンの人数が多いほど上に来ます。",
      vacio: "トレンドはまだありません。今週はまだ誰も投票していません。ランキングを選んで、最初の1票を入れましょう。",
      podio: "現在の表彰台",
      carrusel: {
        rol: "カルーセル",
        lamina: "スライド",
        /** "6件中2件目：いちばんの惑星". */
        posicion: (i: number, total: number, titulo: string) => `${total}件中${i}件目：${titulo}`,
        ver: (i: number, titulo: string) => `${i}件目を見る：${titulo}`,
        anterior: "前のトレンド",
        siguiente: "次のトレンド",
        pausar: "一時停止する",
        reanudar: "再開する",
        pausarCarrusel: "カルーセルを一時停止する",
        reanudarCarrusel: "カルーセルを再開する",
        elegir: "トレンドを選ぶ",
        notaQuieta:
          "アニメーションを一時停止しているため、カルーセルは自動では進みません。矢印か点で切り替えてください。",
        notaEnMarcha: (s: number) =>
          `勢いのあるトレンドほど長く表示されます。このトレンドは約${s}秒です。`
          + "ポインターやキーボードが上にある間、カルーセルは止まります。",
      },
      conVotos: (recientes: number, fans: number) => `今週${votos(recientes)}（ファン${cuenta(fans, "人")}）`,
      sinVotos: (enTemporada: number) => `今週は0票、今シーズンは${votos(enTemporada)}`,
      subio: (nombre: string, desde: number, hasta: number) =>
        `${nombre}が${lugar(desde)}から${lugar(hasta)}に上昇`,
    },

    rankings: {
      titulo: "すべてのランキング",
      votos: (enTemporada: number, enTotal?: number) =>
        enTotal === undefined
          ? `今シーズン${votos(enTemporada)}`
          : `今シーズン${votos(enTemporada)}、通算${votos(enTotal)}`,
      dimensiones: (ranking: string) => `${ranking}の観点`,
      red: "ネットワーク全体を見る",
    },

    pulso: {
      titulo: "投票の鼓動",
      resumen: "点のひとつひとつが、いま有効な1票です。ランキングごとに1行、候補ごとに1色です。",
      vacio: "まだ票がありません。最初の1票が、ここに点として現れます。",
    },

    fiesta: {
      titulo: "お祝いを試す",
      texto:
        "投票が確定すると、こんなふうに見えて、こんな音が鳴ります。音は最初はオフで、ヘッダーのボタンでオンにできます。"
        + "アニメーションを一時停止していると、パペルピカド（切り紙飾り）は降りません。",
      celebrar: "1票をお祝いする",
      celebrarFuerte: "重みのある1票をお祝いする",
      sonidosDeInterfaz: "画面の操作音",
    },

    ejemplo:
      "これはサンプルデータです。サイトがまだチェーンを読み込んでいないため、"
      + "表示されている票は架空のものです。",
  },

  /** Los valores de temporada y espera son provisionales: se dice en la página. */
  paradigma: {
    fuerte: "暫定の値：",
    /** `espera` llega ya escrita ("7日"). */
    nota: (meses: number, espera: string, diasParaPostular: number) =>
      `1シーズンは${meses}か月、無料票を動かせるのは${espera}ごと、各シーズンの初めに新しい候補のラウンドがあり、`
      + `ノミネート期間は${diasParaPostular}日です。`,
    tope: (n: number) => `有料票は各シーズン、ウォレット1つにつき${n}票までです。`,
    freno: "候補者がシーズン中に有料票を集めるほど、有料票の値段も上がります。",
    cierre: "運用しながら調整していきます。",
  },

  graficas: {
    cargando: "グラフを読み込み中…",
    verTabla: "データを表で見る",
    lugar: (n: number) => lugar(n),
  },

  ranking: {
    /** De qué está hecho cada voto (lib/composicion.ts): gratis contra pagados, y fans. */
    composicion: {
      gratis: "愛の票（無料）",
      pagados: "買ったひと押し（有料）",
      fans: "ファン",
      leyenda: "塗りつぶし：愛の票。無料で動かせます。しま模様：買ったひと押し。有料で固定です。お金を払うのは自由ですが、ちゃんと見えます。",
      /** `{nombre}` llega como pieza. */
      otro: "愛の票だけなら{nombre}が1位です。お金でバーは押せても、愛は買えません。",
      igual: "{nombre}は愛の票だけでも1位です。",
    },
    podio: "表彰台",
    subio: (n: number) => `${n}ランクアップ`,
    vistas: {
      etiqueta: "ランキングの表示",
      hoy: "現在",
      hoyNota: "開催中のシーズンで、いま有効な票",
      historico: "通算",
      historicoNota: "各シーズンの結果を合計したもの",
    },
    /** En qué etapa está el ranking. */
    estado: {
      nomination: "ノミネート受付中",
      curation: "審査中",
      voting: "投票受付中",
      consolidated: "定着済み",
      archived: "アーカイブ済み",
    },
    estadoDeTemporada: { current: "開催中", upcoming: "開始前", closed: "終了" },
    general: "総合",
    familia: { etiqueta: "このランキングの観点", titulo: "観点別に見る：" },
    regiones: {
      etiqueta: "地域別のこのランキング",
      titulo: "地域別に見る：",
      todas: "すべての地域",
      tuya: "あなたの地域",
      suma: (n: number) => `${cuenta(n, "地域")}の票を1票ずつ合計しています。`,
      hermano: (region: string) => `地域：${region}。この地域の票は{todas:すべての地域}にも加算されます。`,
      votar: {
        titulo: "あなたの地域で投票",
        entrada: "ここでは投票できません。このランキングは各地域の票を合計したものです。ウォレットは地域ごとに無料票を1票持っています。",
        ir: (region: string) => `${region}で投票する`,
        votos: (n: number) => votos(n),
      },
      grafica: {
        parte: (region: string, n: number) => `${region}：${votos(n)}`,
        resumen: (partes: string[]) => `地域別：${partes.join("、")}。`,
        total: "合計",
        tabla: "候補ごとの地域別の票",
      },
    },
    migas: { etiqueta: "現在地", inicio: "ホーム" },
    datos: {
      /** `rango` llega ya escrito ("2026年12月1日〜2027年2月28日"). */
      temporada: (n: number, rango: string) => `シーズン${n}：${rango}`,
      quedan: (n: number) => `あと${dias(n)}`,
      votosEnTotal: (n: number) => `通算${votos(n)}`,
      votosEnTemporada: (n: number) => `今シーズン${votos(n)}`,
    },
    temporadasNav: { etiqueta: "シーズン一覧", titulo: "シーズン：" },
    irAVotar: (temporada: number) =>
      `投票できるのは開催中のシーズンだけです。{ir:シーズン${temporada}で投票する}`,
    grafica: {
      tituloHistorico: "通算ランキング",
      tituloHoy: "現在のランキング",
      posicionesHistorico: "全シーズン通算の順位",
      posicionesDeTemporada: (temporada: number) => `シーズン${temporada}の順位`,
      columnas: {
        candidato: "候補",
        lugar: "順位",
        votos: "票数",
        fans: "ファン",
        temporadasConVotos: "票が入ったシーズン数",
        gratis: "無料",
        pagados: "有料",
        fecha: "日付",
      },
    },
    /** Una frase que resume el ranking, para lectores de pantalla. */
    resumen: {
      vacio: "このランキングにはまだ候補がいません。",
      sinVotos: (historico: boolean, miembros: number) =>
        `${historico ? "通算では" : "今シーズンは"}まだ誰も投票していません。${numero(miembros)}候補がすべて0票で並んでいます。`,
      puesto: (puesto: number, nombre: string, n: number) => `${lugar(puesto)}は${nombre}（${votos(n)}）`,
      conVotos: (historico: boolean, total: number, puestos: string[]) =>
        `${historico ? "通算" : "今シーズン"}${votos(total)}。${puestos.join("、")}。`,
    },
    historia: {
      titulo: "順位の動き",
      resumen: (temporada: number) =>
        `シーズン${temporada}を通した各候補の順位です。1位がいちばん上です。`,
      tabla: (temporada: number) => `シーズン${temporada}の順位の変化`,
      enHoy: "順位の履歴はシーズンごとに保存されます。{hoy:現在}の表示で見られます。",
    },
    dimensiones: {
      titulo: "観点別",
      resumen: (ejes: string[]) =>
        `総合ランキングと各観点（${ejes.join("、")}）で、それぞれの候補が票の何割を得ているかを示します。`
        + "観点ごとに別々の投票です。",
      tabla: "観点別の得票率",
    },
    temporadas: {
      titulo: "シーズン",
      resumen:
        "シーズンが終わるたびに、ハッシュ付きのスナップショットが保存されます。チェーンを読めば、誰でも計算し直せます。",
      tabla: "このランキングのシーズン",
      columnas: { temporada: "シーズン", fechas: "期間", estado: "状態", huella: "スナップショットのハッシュ" },
    },
  },

  /** La página que se comparte después de votar. */
  compartido: {
    tituloDeRespaldo: "投票",
    /** Va sobre el nombre del candidato, que se muestra en la línea siguiente. */
    votePor: "わたしが投票したのは",
    titulo: (nombre: string) => `${nombre}に投票しました`,
    /** `titulo` es el del ranking, que ya termina con su signo. */
    descripcion: (titulo: string) => `${titulo} いまの順位をチェックして、voteRankingであなたも投票しましょう。`,
    vaEn: (_n: number) => "今シーズンは現在{lugar}位、{votos}票です。",
    ver: "ランキングを見て投票する",
    imagen: "シェア用の画像：{descargar:ダウンロードする}",
    alt: (nombre: string, titulo: string) => `カード：${titulo}で${nombre}に投票しました`,
    pieDeImagen: (puesto: number, n: number) => `${lugar(puesto)} · ${votos(n)}`,
    noExiste: "見つかりません",
  },

  /** Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Los nombres de las redes no se traducen. */
  compartir: {
    boton: "シェア",
    titulo: "シェア",
    candidato: (nombre: string) => `${nombre}をシェア`,
    cerrar: "閉じる",
    menu: "その他の方法",
    copiar: "リンクをコピー",
    copiado: "リンクをコピーしました。",
    sinCopiar: "リンクをコピーできませんでした。アドレスバーからコピーしてください。",
    lista: "SNSとメッセージアプリ",
    en: "{red}でシェア",
    nuevaPestana: "新しいタブで開きます",
    proximamente: "近日対応",
    proximasNota: "グレーのものは、まだウェブから利用できません。今後対応する予定です。",
    aviso:
      "各サービスの名称とロゴはそれぞれの権利者のもので、ボタンの行き先を示すためだけに表示しています。"
      + "ボタンを押すまで、voteRankingが各サービスから何かを読み込むことはありません。協賛・提携・関連はありません。",
    /** `titulo` es el del ranking, que ya termina con su signo. */
    textoRanking: (titulo: string) => `${titulo} voteRankingで投票しよう。`,
    textoCandidato: (nombre: string, titulo: string) => `「${titulo}」で${nombre}に投票しよう。`,
    imagen: {
      alt: (titulo: string) => `ランキングのカード：${titulo}`,
      podio: "現在の表彰台",
      invitacion: "あなたも投票しよう",
      sinVotos: "まだ票がありません。最初の1票をどうぞ",
      descripcion: (titulo: string) => `${titulo} 現在の表彰台をチェックして、voteRankingで投票しよう。`,
    },
  },
  red: {
    titulo: "ネットワーク",
    entrada:
      "voteRankingは決まった形のツリーではありません。コミュニティ、カテゴリ、観点、候補がつながるネットワークです。"
      + "ひとつの候補が、いくつもの枝に同時にいることもあります。この図は、その見方のひとつです。",
    mapa: {
      titulo: "マップ",
      resumen: (nodos: number, rankings: number, relaciones: number) =>
        `ノード${cuenta(nodos, "個")}、ランキング${cuenta(rankings, "件")}、つながり${cuenta(relaciones, "件")}。`
        + "ひし形はランキングで、タップすると開きます。"
        + "ドラッグで移動、ピンチやホイールで拡大できます。",
    },
    lista: {
      titulo: "リストで見るネットワーク",
      resumen: "マップと同じ内容です。じっくり読みたいときや、スクリーンリーダーで読むときにどうぞ。",
      porComunidad: "コミュニティ別のランキング",
      todas: (n: number) => `すべてのつながり（${cuenta(n, "件")}）`,
    },
    /** Cada relación, como frase: {a} y {b} son los dos extremos y {r:…} lo que los une. */
    relaciones: {
      "pertenece-a": "{a}は{b}{r:に属しています}",
      "subcategoria-de": "{a}は{b}{r:のサブカテゴリです}",
      "subdimension-de": "{a}は{b}{r:のサブ観点です}",
      "relacionado-con": "{a}は{b}{r:と関連しています}",
      "compite-en": "{a}は{b}{r:で競っています}",
      "se-ancla-en": "{a}は{b}{r:に紐づいています}",
      mide: "{a}は{b}{r:を測ります}",
      "dimension-de": "{a}は{b}{r:の観点です}",
    },
    tipos: {
      ranking: "ランキング",
      comunidad: "コミュニティ",
      categoria: "カテゴリ",
      dimension: "観点",
      candidato: "候補",
      region: "地域",
      clase: "クラス",
      tipo: "タイプ",
      otro: "その他",
    },
  },

  buscar: {
    caja: {
      etiqueta: "ランキング、候補、コミュニティを検索",
      ejemplo: "ランキング、候補、コミュニティ…",
      ejemploCorto: "ランキングや候補…",
      boton: "検索する",
    },
    titulo: "検索",
    entrada: "ランキング、候補、コミュニティ、観点を探せます。アクセント記号は付けなくても大丈夫です。",
    resultados: (n: number, q: string) => `「${q}」の検索結果：${cuenta(n, "件")}`,
    nada: (q: string) => `「${q}」に一致するものはありません。`,
    prueba: "別の言葉で試すか、{rankings:すべてのランキング}や{red:ネットワーク}を見てみましょう。",
    rankings: "ランキング",
    dimension: (nombre: string) => `観点：${nombre}`,
    region: (nombre: string) => `地域：${nombre}`,
    todasLasRegiones: "すべての地域",
    candidatos: "候補",
    /** En qué lugar va un candidato en un ranking; {ranking} es el enlace al ranking. */
    conLugar: (puesto: number) => `{ranking}で${lugar(puesto)}`,
    sinLugar: "{ranking}に参加中",
    votosHoy: (n: number) => `今シーズン${votos(n)}`,
    sinRanking: "まだどのランキングにも参加していません",
    enLaRed: "ネットワーク内",
    verEnLaRed: "ネットワークで見る",
  },

  /** Votar: la mesa de candidatos y la hoja que sube al tocar "投票する". */
  voto: {
    mesa: {
      titulo: "投票しよう",
      sinTemporada: "いま開催中のシーズンがないため、今は投票できません。",
      sinWallet:
        "シーズン最初の1票は無料で、あとから動かせます。見てまわるだけならウォレットは不要です。"
        + "接続をお願いするのは「投票する」を押したときだけです。{guia:テスト用ウォレットの作り方}",
      sinVotar: "今シーズンはまだ投票していません。最初の1票は無料です。",
      /** `{nombre}` es el candidato que tiene el voto gratis. */
      gratisCon: (yaSePuedeMover: boolean, espera: string) => (yaSePuedeMover
        ? "あなたの無料票は{nombre}に入っています。もう動かせます。"
        : `あなたの無料票は{nombre}に入っています。あと${espera}で動かせます。`),
      pagados: (quedan: number, tope: number, costo: string) => (quedan > 0
        ? `有料票は${tope}票のうち、あと${quedan}票使えます。次の1票は${costo}からです。`
        : `今シーズンの有料票${tope}票は使い切りました。`),
      practicaFuerte: "練習モード。",
      practica:
        "Xamanにまだ接続できないため、この票はこのブラウザにだけ保存され、チェーンには送られません。"
        + "投票の感覚を試すためのものです。",
      borrar: "練習の票を消す",
      tuVotoGratis: "あなたの無料票",
      votosTuyos: (n: number) => `あなたの票：${votos(n)}`,
      votarPor: (nombre: string) => `${nombre}に投票する`,
      votar: "投票する",
      reglas: (espera: string, tope: number, precios: string[]) =>
        `無料票：シーズンごとにウォレット1つにつき1票。${espera}ごとに動かせます。`
        + `有料票：シーズンごとに${tope}票まで。1票ごとに前より高くなり（${precios.join("、")}…）、`
        + "入れたあとは固定されます。いずれも暫定の値です。",
      /** El freno por candidato (cost.py), cuando la temporada lo tiene. */
      freno:
        "候補者が今シーズン集めた有料票が（誰からでも）多いほど、次の1票は高くなります。"
        + "たくさんのウォレットに分けても安くはなりません。",
    },
    hoja: {
      pasos: { etiqueta: "投票のステップ", elegir: "選ぶ", firmar: "署名", confirmar: "確定", listo: "完了：" },
      cerrar: "閉じる",
      titulo: {
        confirmado: "投票が確定しました！",
        rechazado: "この支払いは票になりませんでした",
        votarPor: (nombre: string) => `${nombre}に投票する`,
      },
      firma: {
        practica: "練習用ウォレットで署名中…",
        preparando: "署名リクエストを準備中…",
        enviada: "スマホのXamanに署名リクエストを送りました。ここからも開けます。",
        abre: "Xamanを開いて、内容を確認してから署名してください。",
        abrir: "Xamanを開いて署名する",
        qrAlt: "署名リクエストのQRコード",
        qrPie: "パソコンの場合：Xamanで読み取ってください。",
        esperando: "署名を待っています",
      },
      firmado: {
        linea: "署名できました！あなたの票を届けています。",
        practica: "練習モードで確定中",
        cadena: "チェーンでの確定を待っています",
      },
      hecho: {
        sello: "投票確定",
        movido: (de: string, a: string) => `無料票を${de}から${a}に動かしました。`,
        pagado: (nombre: string) => `有料票が${nombre}に加わりました。シーズン中ずっと固定されます。`,
        gratis: (nombre: string, espera: string) =>
          `あなたの無料票は${nombre}に入っています。あと${espera}で動かせます。`,
        /** `{nombre}`, `{lugar}` (el número del lugar) y `{votos}` (el número de votos) llegan como piezas. */
        posicion: (_votos: number) => "{nombre}は現在{lugar}位、{votos}票です。",
        practica: "練習の票でした。このブラウザにだけ保存されています。",
      },
      tarde: "票の署名は済みましたが、まだ集計に入っていません。まもなくランキングに表示されます。",
      errores: {
        sinCuenta:
          "プロジェクトのアカウントがまだ設定されていないため、チェーンではまだ投票できません。",
        cancelada: "署名をキャンセルしました。票は送られていません。",
        firma: "票に署名できませんでした。",
      },
      conectar: {
        gratis: "シーズン最初の1票は無料です。",
        practica: "Xamanにまだ接続できないため、練習用ウォレットで投票します。チェーンには何も送られません。",
        xaman: "投票するには、TestnetでXamanウォレットを接続してください。",
        conectando: "接続中…",
        usarPractica: "練習用ウォレットを使う",
        conectarXaman: "Xamanを接続する",
        guia: "ウォレットがまだありませんか？テスト用の作り方はこちら",
      },
      opciones: {
        sinLector: "チェーンからあなたの票を読み込めなかったため、表示中の料金は正確でないことがあります。",
        gratis: (nombre: string) => `無料票を${nombre}に入れる`,
        gratisNota: (espera: string) => `無料です。入れてから${espera}たつと動かせます。`,
        mover: "無料票をここに動かす",
        moverNota: (de: string) => `いまは${de}に入っています。動かすのは無料です。`,
        moverEspera: (de: string, espera: string) =>
          `あなたの無料票は${de}に入っています。あと${espera}でここに動かせます。`,
        pagado: (costo: string) => `${costo}で有料票を1票追加する`,
        pagadoNota: (numero: number, tope: number, nombre: string) =>
          `今シーズンの有料票${tope}票のうち${numero}票目で、${nombre}に固定されます。`
          + "1票ごとに前より高くなります。Testnetでは、価値のないテスト用XRPで支払います。",
        pagadoTope: (tope: number) => `今シーズンの有料票${tope}票は使い切りました。`,
      },
      acciones: {
        compartir: "シェアする",
        otraVez: "もう一度投票する",
        volver: "戻る",
      },
      /** El texto que se comparte después de votar. */
      compartir: (nombre: string, ranking: string) => `「${ranking}」で${nombre}に投票しました。あなたは？`,
      sigue: "このシートは閉じても大丈夫です。票はそのまま届きます。",
    },
    /** Por qué un pago no contó como voto. */
    rechazos: {
      unknown_ranking: "そのランキングはカタログにありません。",
      no_season: "いま開催中のシーズンがありません。",
      unknown_candidate: "その候補はこのランキングに参加していません。",
      not_yet_member: "その候補はまだランキングに入っていませんでした。",
      retired_candidate: "その候補はすでにランキングから外れています。",
      underpaid: "支払いがその票の料金に足りませんでした。",
      same_candidate: "あなたの無料票は、すでにその候補に入っていました。",
      cooldown: "無料票を動かすための待ち時間が、まだ過ぎていません。",
      paid_cap: "今シーズンの有料票はすべて使い切りました。",
      archived_ranking: "そのランキングはアーカイブ済みのため、投票を受け付けていません。",
      grouping_ranking: "そのランキングは各地域の票を合計するものです。投票は各地域のランキングで行います。",
      payment_failed: "支払いがネットワーク上で失敗したため、票として数えられませんでした。",
      sanctioned_wallet: "このウォレットは大勢のふりをしたため追放されたので、票は数えられません。",
      otro: "投票のルールに合わなかったため、この支払いは票として数えられませんでした。",
    },
    gratis: "無料",
  },

  /** La wallet en la cabecera y lo que puede fallar al usarla. */
  wallet: {
    conectando: "接続中…",
    practica: "練習用ウォレット",
    conectar: "ウォレットを接続する",
    /** Por código (lib/wallets/types.ts). `{red}` es el nombre de la cadena. */
    errores: {
      conectar: "ウォレットを接続できませんでした",
      sin_clave: "サイトの設定にXamanのキーがありません",
      no_es_prueba: "{red}はテスト用のネットワークではありません",
      no_lista: "Xamanで署名する準備ができていません",
      sin_solicitud: "Xamanがリクエストを作成できませんでした",
      sin_cuenta: "ウォレットを読み取れませんでした",
      sin_firma: "Xamanから署名が返ってきませんでした",
      cancelada: "署名されなかったため、何も接続されていません。いつでもやり直せます。",
      otra_ventana: "その署名は、別のブラウザーで始めたものか、時間が経ったものです。ここでもう一度接続してください。",
    },
  },

  /** La cuenta del fan en la cabecera: estado, apodo, dirección y edad (docs/CUENTA.md).
   * La pregunta de la edad es neutral: ningún texto dice qué respuesta deja pasar. */
  cuenta: {
    abrir: "あなたのアカウント",
    cerrar: "閉じる",
    estado: { dentro: "接続中", practica: "練習", vencida: "もう一度署名する" },
    vencida: "Xamanが署名を覚えているのは24時間です。投票するには、もう一度署名してください。その間も、読んだり書いたりできます。",
    salir: "ログアウト",
    salirNota: "ログアウトすると、このブラウザーのセッションが終了し、ウォレットの接続も切れます。投票はそのまま残ります。",
    direccion: {
      titulo: "ウォレットのアドレス",
      copiar: "アドレスをコピー",
      copiada: "コピーしました",
      sinCopiar: "コピーできませんでした。選択して手動でコピーしてください。",
      publica: "このサイトでは、アドレスの代わりにニックネームを表示します。便利にするためのもので、匿名にはなりません。投票はXRP Ledger上で公開されています。",
    },
    apodo: {
      campo: "ニックネーム",
      guardar: "保存",
      reglas: "3〜24文字。文字、数字、スペース、ハイフンが使えます。変更は1日1回です。",
      borrar: "ニックネームを削除",
      otro: "別の名前にする",
      guardado: "保存しました。",
      borrado: (n: string) => `完了です。新しい名前は${n}です。`,
      fallo: "ニックネームを変更できませんでした",
      /** Lo usa la moderación. */
      equipo: { titulo: "ニックネームをリセット", boton: "リセットする", listo: (n: string) => `完了です。新しいニックネームは${n}です。` },
    },
    edad: {
      titulo: "アカウントの作成まで、あと1つだけ質問です",
      campo: "何歳ですか？",
      nota: "保存するのは年齢の範囲だけです。正確な年齢は保存しません。",
      seguir: "続ける",
      ahoraNo: "今はやめてログアウト",
      numero: "年齢を数字で入力してください。",
      fallo: "回答を保存できませんでした",
      sinCuenta: { titulo: "回答ありがとうございます", texto: "今はアカウントを作成できません。サイトの内容は、これからも自由にご覧いただけます。", seguir: "続けて見る" },
      sinPagos: "このアカウントでは有料票は使えません。無料票は同じように数えられます。",
      sinApoyos: "このアカウントでは応援の支払いは利用できません。お気持ちをありがとうございます！",
    },
    errores: {
      salir: "オフラインのため、このブラウザーではまだログイン中です。接続が戻ったらもう一度お試しください。",
      pausa: "今はこのブラウザーでアカウントを作成できません。そのままご覧いただけます。",
    },
  },

  /** El foro: hilos, mensajes, reportes. */
  foro: {
    titulo: "フォーラム",
    tituloHilo: "フォーラムのスレッド",
    entrada:
      "ここでは候補をノミネートしたり、リストについて話し合ったり、新しいランキングを提案したりできます。"
      + "読むのは誰でもOK。書き込むにはウォレットでログインします。",
    moderacion: "{enlace:モデレーションと公開記録}：何が非表示になり、誰がなぜ決めたのかを確認できます。",
    filtros: {
      etiqueta: "スレッドの種類",
      todo: "すべて",
      discussion: "トーク",
      nomination: "ノミネート",
      ranking_proposal: "ランキングの提案",
    },
    tipos: { discussion: "トーク", nomination: "ノミネート", ranking_proposal: "ランキングの提案", comments: "コメント" },
    roles: { fan: "ファン", moderator: "モデレーター", admin: "管理者" },
    /** Motivos para reportar algo. */
    motivos: {
      spam: "スパムや宣伝です",
      abuse: "誰かを攻撃したり、嫌がらせをしたりしています",
      off_topic: "テーマと関係がありません",
      illegal: "違法の可能性があります",
      rights: "権利者の許可なく使っています",
      other: "その他の理由",
    },
    cargandoHilos: "スレッドを読み込み中…",
    vacio: "ここにはまだスレッドがありません。",
    vacioDentro: "下から最初のスレッドを立てましょう。",
    vacioFuera: "ウォレットでログインして、最初のスレッドを立てましょう。",
    fila: {
      en: (ranking: string) => `ランキング：${ranking}`,
      mensajes: (n: number) => `メッセージ${cuenta(n, "件")}`,
      ultimo: (hace: string) => `最終投稿：${hace}`,
      cerrado: "返信は締め切り",
      oculto: "モデレーションにより非表示",
    },
    nuevo: {
      titulo: "スレッドを立てる",
      que: "何を立てますか",
      conversacion: "トーク",
      propuesta: "新しいランキングの提案",
      campoTitulo: "タイトル",
      ejemplo: "いちばん恐れられているドラゴンは？",
      campoMensaje: "メッセージ",
      nota:
        "何に投票するのか、どんな候補が入るのかを書いてください。今のところ、ランキングはこうした提案をもとに運営チームが作ります。",
      publicado: "スレッドを投稿しました。{ver:スレッドを見る}",
      publicando: "投稿中…",
      publicar: "スレッドを投稿する",
    },
    puerta: {
      cerrado: "フォーラムは、サーバーが動き出したら開きます。それまではランキングを見てまわれます。",
      /** `{direccion}` es la wallet, abreviada. */
      dentro: (rol: string, practica: boolean) =>
        `{direccion}${rol === "admin" ? "（管理者）" : rol === "moderator" ? "（モデレーター）" : ""}として`
        + `${practica ? "練習用ウォレットで" : ""}ログイン中です。`,
      salir: "ログアウト",
      entrando: "ログイン中…",
      entrar: "ウォレットでログインする",
      para: {
        escribir: "書き込むにはログインしてください。読むだけなら不要です。",
        responder: "返信するにはログインしてください。読むだけなら不要です。",
        postular: "ノミネートや応援をするにはログインしてください。読むだけなら不要です。",
        equipo: "運営チームの方はログインしてください。読むだけなら不要です。",
        bandeja: "メッセージを読むには管理者のウォレットでログインしてください。",
        comentar: "コメントするにはログインしてください。読むだけならログインは不要です。",
      },
    },
    firma: {
      fuerte: "Xamanで署名して、フォーラムにログインしましょう。",
      texto: "署名は無料で、チェーンには送られません。",
      aviso: "スマホに通知を送りました。",
      abrelo: "ボタンから開くか、コードを読み取ってください。",
      abrir: "Xamanを開く",
      qrAlt: "フォーラムへのログインに署名するためのQRコード",
      sinFirma: "署名しなかったため、ログインしていません。いつでもやり直せます。",
    },
    /** Lo que puede fallar, por código: los avisos que nacen en el navegador
     * y, además, los del servidor del foro (que en español ya llegan escritos). */
    /** Sanciones y escalera de alcance (docs/SANCIONES.md): lo que ve la propia wallet y su marca pública. */
    estado: {
      /** `motivo` es lo que escribió el equipo al advertir. */
      advertida: (motivo: string) =>
        `チームからの警告：${motivo}。ルールでは大勢のふりをすること（ウォレットファーム、ボット、偽のアカウント）は禁止です。`
        + "警告は1回だけです。次はこれらのウォレットが追放されます。",
      expulsada: "このウォレットは大勢のふりをしたため追放されました。票は数えられず、フォーラムにも書き込めません。",
      revision: "違反が2回確認されたため、あなたの投稿は他の人に表示される前にチームの承認を待ちます。",
      fuera: "違反が3回確認されたため、このウォレットはフォーラムに書き込めなくなりました。",
      plegado: "ルール違反のため、チームが折りたたみました。",
      mostrar: "それでも表示する",
      pendiente: "チームの承認待ちです。あなたとチームだけに表示されています。",
      retirado: "チームが削除しました。",
      sancionada: "制裁済み",
      sancionadaTitulo: "大勢のふりをしたため追放",
    },
    errores: {
      error: "フォーラムで問題が起きました。",
      offline: "接続がありません。インターネットを確認して、もう一度お試しください。",
      bad_data: "入力内容を確認してください。形式が合っていないものがあります。",
      no_sign: "このウォレットは、まだフォーラムへのログインに署名できません。",
      practice_disabled: "フォーラムでは練習用ウォレットを使えません。書き込みにはXamanが必要ですが、サイトではまだ準備中です。読むのはどなたでもできます。",
      grouping_ranking: "このランキングは各地域の票を合計するものです。ラウンドは各地域のランキングで開きます。",
      translation_off: "現在、翻訳は利用できません。",
      translation_limit: "今日は翻訳をたくさん使いました。明日また試してください。",
      translation_month: "今月の翻訳枠を使い切りました。来月また試してください。",
      translation_failed: "今は翻訳できませんでした。少ししてからもう一度試してください。",
      archived: "このランキングはお別れ済みのため、コメントは受け付けていません。",
      comments_hidden: "チームが確認のため、このランキングのコメントを非表示にしています。",
      banned: "このウォレットは大勢のふりをしたため追放されました。間違いだと思う場合は、お問い合わせフォームからご連絡ください。",
      forum_banned: "違反が3回確認されたため、このウォレットはフォーラムに書き込めなくなりました。",
      under_review: "新しい投稿はチームの承認待ちになるため、今はスレッドや候補の推薦を始められません。",
      single_off: "1回の署名でのログインは、サーバーでまだ準備中です。",
      bad_receipt: "Xamanで署名を確認できませんでした。もう一度お試しください。",
      old_receipt: "その署名は以前のものです。もう一度ログインしてください。",
      receipt_unavailable: "今はXamanで署名を確認できません。少し待ってからもう一度お試しください。",
      wrong_network: "ウォレットが別のネットワークになっています。XamanでXRPL Testnetに切り替えて、もう一度接続してください。",
      wrong_wallet: "別のウォレットでログインしています。ログアウトして、このウォレットを接続してください。",
      bad_age: "年齢を数字で入力してください。",
      age_set: "この質問にはもう回答済みです。変更できるのは、回答から30日後です。",
      age_required: "先にアカウントを完成させてください。年齢がまだ入力されていません。",
      pay_age: "このアカウントでは支払いは利用できません。無料票は同じように数えられます。",
      nickname_length: "ニックネームは3〜24文字です。",
      nickname_letters: "文字、数字、スペース、ハイフンを使い、文字を1つ以上入れてください。",
      nickname_taken: "そのニックネーム、または同じように読める名前がすでに使われています。別の名前をお試しください。",
      nickname_reserved: "運営や有名人と間違われるおそれがあります。別の名前をお試しください。",
      nickname_soon: "ニックネームの変更は1日1回です。削除はいつでもできます。",
      bad_text: "翻訳は1〜4000文字で入力してください。",
      same_lang: "その文章はすでにその言語で書かれています。",
      bad_status: "その状態はありません。",
      bad_lang: "その言語はこのサイトにありません。",
      entrar: "フォーラムにログインできませんでした。",
      // Avisos del servidor del foro.
      bad_challenge: "チャレンジの期限が切れたか、すでに使われています。もう一度お試しください。",
      bad_signature: "この署名は、このウォレットでは有効ではありません。",
      login_required: "これをするには、ウォレットでログインしてください。",
      master_disabled: "このアカウントはマスターキーが無効になっています。いま使っているキーで署名してください。",
      no_account: "このアカウントはまだXRPL上にありません。テスト用XRPで有効化してください。",
      forbidden: "これをする権限がありません。",
      muted: "あなたのウォレットは、いまフォーラムで一時停止中です。",
      signature_required: "管理者は、必ずウォレットで署名してログインします。",
      not_found: "もう存在しないか、見つかりませんでした。",
      already_member: "その候補は、すでにこのランキングで競っています。",
      bad_community: "その短い名前は、ネットワーク上でコミュニティではない別のものに使われています。",
      bad_slug: "小文字の英字・数字・ハイフンで短い名前を決めてください。",
      closed: "すでに締め切られていて、応援も変更も受け付けていません。",
      curating: "このラウンドの審査はまだ終わっていません。",
      decided: "このノミネートはすでに結果が決まっています。",
      duplicate: "このラウンドでは、その名前がすでにノミネートされています。",
      exists: "そのランキングはすでにあります。",
      is_admin: "そのウォレットは、設定で管理者になっています。",
      admin_only: "モデレーターの一時停止と解除ができるのは管理者だけです。",
      locked: "このスレッドは返信を締め切っています。",
      no_round: "いま開いているラウンドはありません。",
      not_closed: "そのラウンドには、まだ最終リストがありません。",
      not_nominating: "このランキングは、いまノミネートを受け付けていません。",
      not_open: "ラウンドはまだ始まっていません。",
      own_content: "自分が書いたものは報告できません。",
      pending: "まだ結果が決まっていないノミネートがあります。",
      round_open: "このランキングには、すでに開いているラウンドがあります。",
      too_few: "承認された候補が少なすぎて、リストを確定できません。",
      bad_action: "その操作は、ここでは使えません。",
      bad_address: "XRPLのアドレスではないようです。",
      bad_anchor: "そのトランザクションは、このリストのハッシュと一致しません。",
      bad_decision: "選べるのは、承認・統合・不採用のいずれかです。",
      bad_kind: "その種類のスレッドはありません。",
      bad_length: "文章が短すぎるか、長すぎます。",
      bad_merge: "同じラウンドの、まだ有効な別のノミネートを選んでください。",
      bad_reason: "リストから理由を選んでください。",
      bad_role: "できるのは、モデレーターに任命するか、ファンに戻すことだけです。",
      bad_target: "モデレーションや報告の対象になるのは、メッセージかスレッドだけです。",
      bad_tx: "XRPLのトランザクションIDではないようです。",
      busy: "ログインが混み合っています。数分後にもう一度お試しください。",
      rate_limited: "今日の上限に達しました。また明日お試しください。",
      chain_unavailable: "XRPLであなたのアカウントを確認できませんでした。少ししてからもう一度お試しください。",
      no_chain: "このサーバーは、いまチェーンを読み取れません。",
      no_server: "フォーラムは、サーバーが動き出したら開きます。それまではランキングを見てまわれます。",
      bad_origin: "この操作はvoteRankingからしか行えません。",
      bridge_only: "フォーラムのサーバーがリクエストを受け付けませんでした。数分後にもう一度お試しください。",
      too_big: "送るにはサイズが大きすぎます。",
      bad_server: "フォーラムのサーバーから、読み取れない応答が返ってきました。",
    },
    hilo: {
      noDisponible: "スレッドを表示できません",
      volver: "フォーラムに戻る",
      cargando: "スレッドを読み込み中…",
      migas: "現在地",
      postulacion: (estado: string) => `ノミネート：${estado}`,
      cerrado: "返信は締め切り",
      oculto: (motivo: string) => `モデレーションにより非表示${motivo ? `：${motivo}` : ""}`,
      notaOculto: "このスレッドは非表示です。返信するには、まず表示に戻す必要があります。",
      notaCerrado: "このスレッドは返信を締め切っています。",
      /** Va después de la dirección de quien escribió. */
      abrio: (hace: string) => `スレッドを作成（${hace}）`,
      respondio: (hace: string) => `返信（${hace}）`,
      retirado: "投稿者がこのメッセージを取り下げました。",
      /** El botón para leer un mensaje en el idioma de la página (docs/TRADUCCION.md). */
      traduccion: {
        traducir: "翻訳する",
        verOriginal: "原文を見る",
        traduciendo: "翻訳中…",
        automatica: "自動翻訳",
        escritoEn: "原文の言語：",
      },
      ocultoRevision: "確認が済むまで、モデレーションによりメッセージを非表示にしています。",
      ocultoMod: (motivo: string) => `非表示${motivo ? `：${motivo}` : ""}。モデレーターにだけ見えています。`,
      confirmarRetiro: "メッセージを取り下げますか？本文は完全に削除されます。",
      retirar: "メッセージを取り下げる",
      reportar: "報告する",
      sinRevisar: (n: number) => `未確認の報告${cuenta(n, "件")}`,
      reporte: {
        elige: "理由を選んでください。",
        ya: "すでに報告済みです。",
        ocultado: "ありがとうございます。あなたの報告により、モデレーターが確認するまで非表示になりました。",
        gracias: "ありがとうございます。モデレーターが確認します。",
        porQue: "報告する理由は？",
        porQueHilo: "このスレッドを報告する理由は？スレッド全体が報告されます。",
        nota: "モデレーターに伝えたいこと（任意）",
        privado: "あなたの報告は公開されません。モデレーションの記録に、誰が報告したかが載ることはありません。",
        mandar: "報告を送る",
        cancelar: "キャンセル",
      },
      mod: {
        ocultar: "非表示にする",
        dejarVisible: "表示に戻す",
        seQueda: "確認済み：表示のまま",
        cerrar: "返信を締め切る",
        reabrir: "返信を再開する",
        elHilo: "スレッド",
        elMensaje: "メッセージ",
        motivo: "理由（記録に公開されます）",
        cancelar: "キャンセル",
        falta: "違反を確認",
        retirar: "すぐに削除",
        aprobar: "承認",
        categoria: "削除の理由",
        categorias: { threat: "脅迫", personal_data: "個人情報", child_abuse: "児童虐待", other_illegal: "その他の違法なコンテンツ" },
        /** Lo que pasó con el autor tras la falta. */
        escalon: { folded: "違反1回目：投稿は折りたたまれます。", review_required: "違反2回目：新しい投稿は承認待ちになります。", forum_banned: "違反3回目：フォーラムに書き込めなくなります。" },
      },
      responder: { titulo: "返信する", publicando: "投稿中…", publicar: "返信を投稿する" },
    },
    /** Avisos de un campo mal llenado; `campo` es uno de `campos`. */
    largo: {
      falta: (campo: string) => `${campo}：入力してください。`,
      corto: (campo: string, minimo: number) => `${campo}：${minimo}文字以上で入力してください。`,
      largo: (campo: string, maximo: number, lleva: number) =>
        `${campo}：${maximo}文字まで入力できます（現在${lleva}文字）。`,
    },
    campos: {
      comentario: "コメント",
      titulo: "タイトル",
      mensaje: "メッセージ",
      respuesta: "返信",
      motivo: "理由",
      pregunta: "質問",
      nombre: "名前",
      porQue: "推薦理由",
    },
  },

  /** El ciclo de un ranking: postular, curar, lista final. */
  ciclo: {
    titulo: {
      fundadora: "最初のリストを作ろう",
      nuevos: "新しい候補のラウンド",
      sinRonda: "リストができるまで",
    },
    /** Qué le dice la página a un fan sobre la ronda, en una frase. Las fechas
     * llegan ya escritas ("2027年2月28日") y `falta` también ("3日", "1日未満"). */
    frase: {
      proxima: (fecha: string) => `新しい候補をノミネートできる次のラウンドは、${fecha}に始まります。`,
      sinRonda: "今は、候補をノミネートできるラウンドがありません。",
      abre: (fecha: string) => `ラウンドは${fecha}に始まります。`,
      postular: (falta: string) => `候補のノミネートを受付中です。締め切りまであと${falta}です。`,
      porCerrar: "運営チームがまもなく最終リストを確定します。",
      curando: (falta: string) => `運営チームがノミネートを審査中です。最終リストはあと${falta}で確定します。`,
      cerrada: "このラウンドの最終リストは確定済みです。",
    },
    postulaciones: "このラウンドのノミネート",
    nadie: "まだ誰もノミネートしていません。",
    primera: "あなたが最初のひとりになれます。",
    nota: (etapa: string, diasParaPostular: number, diasParaCurar: number) =>
      `現在のステージ：${etapa}。期間は暫定で、ノミネートに${diasParaPostular}日、審査に${diasParaCurar}日です。`
      + "運用しながら調整していきます。ノミネートも応援も無料で、チェーンには何も送られません。",
    cinta: {
      etiqueta: (ronda: number, avance: number) => `ラウンド${ronda}：全体の${avance}%まで進みました`,
      postular: "ノミネート",
      curar: "審査",
      hasta: (fecha: string) => `${fecha}まで`,
      listaFinal: "最終リスト",
      hoy: "今日",
    },
    estados: {
      pending: "審査待ち",
      approved: "承認",
      merged: "ほかと統合",
      rejected: "不採用",
      withdrawn: "取り下げ",
    },
    fila: {
      apoyos: (n: number) => `応援${cuenta(n, "件")}`,
      apoyas: "応援中",
      apoyar: "応援する",
      motivoDelEquipo: (motivo: string) => `運営チームからの理由：${motivo}`,
      retirar: "ノミネートを取り下げる",
      confirmarRetiro: (nombre: string) => `${nombre}のノミネートを取り下げますか？`,
      oculta: "モデレーションで非表示になったノミネート",
    },
    curar: {
      aprobar: "承認する",
      juntarCon: "ほかと統合する",
      juntar: "統合する",
      rechazar: "不採用にする",
      slug: "候補の短い名前（票に記録され、あとから変更できません）",
      seJunta: "統合先",
      motivo: "理由（公開されます）",
      cancelar: "キャンセル",
      slugMalo: "短い名前に使えるのは、小文字の英字・数字・ハイフンです。",
      eligeCual: "統合先を選んでください。",
    },
    postular: {
      titulo: "候補をノミネートする",
      nombre: "名前",
      porQue: "このランキングにふさわしい理由",
      nota: "話し合い用のスレッドが立ちます。ノミネートすると、あなたの応援も入ります。",
      postulando: "ノミネート中…",
      postular: "ノミネートする",
    },
    cierre: {
      fuerte: "審査が終わりました。",
      texto: (fundadora: boolean) =>
        `リストを確定すると、承認された候補が競い始め${fundadora ? "、最初のシーズンがスタートし" : ""}ます。`,
      boton: "最終リストを確定する",
      confirmar: "最終リストを確定しますか？承認された候補は今から競い始め、元には戻せません。",
    },
    huella: {
      resumen: (ronda: number, publicada: boolean) =>
        `ラウンド${ronda}の最終リストのハッシュ${publicada ? "：XRPLに公開済み" : ""}`,
      /** `{fecha}` y `{huella}` llegan como piezas. */
      cerrada: "リストは{fecha}に確定しました。SHA-256ハッシュは{huella}です。下のテキストから、誰でも計算し直せます。",
      publicada: "XRPLのTestnetに、トランザクション{tx}で公開されています。",
      publica:
        "プロジェクトのアカウントを使って、Xamanからハッシュを公開してください。変更なしのAccountSetなので、"
        + "かかるのはTestnetのネットワーク手数料だけです。",
      esperando: "署名を待っています…",
      boton: "ハッシュをXRPLに公開する",
      abrir: "Xamanを開いて署名する",
      yaPublicada: "もう公開しましたか？トランザクションIDを貼り付けてください",
      comprobar: "確認する",
      sinPublicar: "まだチェーンに公開されていません。",
      noPuede: "このウォレットではハッシュを公開できません。プロジェクトのアカウントでXamanを使ってください。",
      faltaCuenta: "サーバーの設定にプロジェクトのアカウントがありません。",
      sinFirma: "署名されませんでした。ハッシュはまだ公開されていません。",
      /** `problema` llega sin punto final. */
      espera: (problema: string) =>
        `${problema}。新しいトランザクションなら、数秒待ってからもう一度確認してください。`,
    },
  },

  /** La página de moderación: la cola del equipo, sus herramientas y el registro público. */
  moderacion: {
    /** La revisión de las traducciones del catálogo (docs/TRADUCCION.md). */
    traducciones: {
      tituloDePagina: "カタログの翻訳",
      titulo: "カタログの翻訳",
      entrada: "ランキングの質問とネットワークの名前はスペイン語で書かれています。ここでスタッフが各言語への翻訳を確認します。未確認のものはサイトに自動翻訳として表示されます。",
      soloStaff: "翻訳の確認はスタッフだけができます。",
      idioma: "言語",
      filtro: "表示",
      pendientes: "未確認",
      todas: "すべて",
      cargando: "翻訳を読み込み中…",
      nada: "この言語で確認するものはありません。",
      original: "原文",
      dondeSale: "表示場所",
      traduccion: "翻訳",
      aprobar: "保存して承認",
      guardado: "保存しました。",
      estados: {"missing": "未翻訳", "draft": "自動翻訳の下書き", "reviewed": "確認済み"},
      cuenta: "確認済み{revisadas}件、下書き{borradores}件、未翻訳{faltan}件。",
      mes: "フォーラムの翻訳：今月 {tope} 文字中 {usado} 文字。",
      apagada: "フォーラムの翻訳はオフです。プロバイダーのキーがありません。",
    },
    tituloDePagina: "フォーラムのモデレーション",
    titulo: "モデレーション",
    entrada:
      "メッセージはすぐに公開され、あとから確認されます。非表示になったものも削除はされず、"
      + "すべての判断が理由とともにここに残ります。誰が報告したかは公開されません。",
    pausas: "一時停止中",
    equipo: { titulo: "運営チーム", vacio: "まだ誰も任命されていません。" },
    registro: {
      titulo: "公開記録",
      vacio: "まだ判断の記録はありません。",
      /** Las tres piezas van seguidas: acción + motivo + quién y cuándo. */
      porque: (motivo: string) => `（理由：「${motivo}」）`,
      decidio: (rol: string, quien: string, hace: string) => `。${hace}、${rol}の${quien}が決めました。`,
      automatico: (hace: string) => `。${hace}、自動で行われました。`,
      /** Cada decisión, con `{que}` en el lugar de aquello sobre lo que se decidió. */
      acciones: {
        hide: "{que}を非表示にしました",
        restore: "{que}を表示に戻しました",
        lock: "{que}の返信を締め切りました",
        unlock: "{que}の返信を再開しました",
        auto_hide: "{que}が報告により自動で非表示になりました",
        set_role: "{que}の役割を変更しました",
        mute: "{que}を一時停止しました",
        unmute: "{que}の一時停止を解除しました",
        ranking_created: "ランキング{que}を作成しました",
        round_opened: "{que}でラウンドを開始しました",
        nomination_approved: "{que}のノミネートを承認しました",
        nomination_merged: "{que}のノミネートを統合しました",
        nomination_rejected: "{que}のノミネートを不採用にしました",
        round_closed: "{que}のリストを確定しました",
        list_anchored: "{que}のハッシュをXRPLに公開しました",
        translation_saved: "{que}を確認しました",
        fault: "{que}の違反を確認しました",
        remove: "{que}を削除しました",
        approve: "{que}を承認しました",
        warn_wallets: "{que}に警告しました",
        ban_wallets: "{que}を追放しました",
        lift_sanction: "{que}の制裁を解除しました",
        unlist_funder: "{que}をブラックリストから外しました",
        nickname_reset: "{que}のニックネームをリセットしました",
      },
      objetos: {
        translation: "カタログの翻訳",
        post: "メッセージ",
        thread: "スレッド",
        member: "ウォレット",
        ranking: "ランキング",
        nomination: "候補",
        wallet: "ウォレットのグループ",
      },
      ronda: (n: number) => `ラウンド${n}`,
      /** En lugar del nombre de una postulación cuyo hilo está oculto. */
      oculta: "（モデレーションで非表示）",
    },
    cola: {
      titulo: "確認待ち",
      vacio: "未確認の報告はありません。",
      reportes: (n: number) => `報告${cuenta(n, "件")}`,
      /** `{reportes}` y `{hilo}` llegan como piezas. */
      enHilo: "{reportes}：スレッド「{hilo}」",
      enMensaje: "{reportes}：「{hilo}」内のメッセージ",
      yaOculto: "（非表示済み）",
      /** Cuántos de esos reportes son de wallets nuevas (no suman para ocultar). */
      nuevas: (n: number) => `（うち${cuenta(n, "件")}は新しいウォレットからで、非表示の判定には数えません）`,
      sinTexto: "本文なし",
      detalle: (motivos: string) => `理由：${motivos}。投稿者：{autor}`,
    },
    /** Granjas de wallets: quien finge ser muchos (docs/SANCIONES.md). */
    sanciones: {
      titulo: "ウォレットファーム",
      nota: "同じアカウントから資金を受け、一緒に投票しているウォレットです。チームへの手がかりであって証拠ではありません。取引所やTestnetのフォーセットは多くの本物のファンに資金を出しています。まず警告し、その後に追放します。",
      leer: "資金元をチェーンから読み込む",
      pendientes: (n: number) => `資金元をまだ読み込んでいないウォレット：${numero(n)}件。`,
      leidas: (n: number, con: number) => `${numero(n)}件を確認し、${numero(con)}件で資金元がわかりました。`,
      vacio: "同じ資金元で投票しているウォレットのグループはありません。",
      /** `{fondeo}` llega como pieza. */
      grupo: (wallets: number, gratis: number, pagados: number) =>
        `{fondeo}が資金を出したウォレット${numero(wallets)}件：無料票${numero(gratis)}、有料票${numero(pagados)}。`,
      motivo: "理由（ウォレットに表示されます）",
      advertir: "このグループに警告",
      expulsar: "このグループを追放し、資金元をブラックリストに入れる",
      confirmar: "追放に二度目のチャンスはなく、すべての票が数え直されます。これらのウォレットを追放しますか？",
      enLista: "資金元はブラックリスト入り",
      sancionadas: "制裁されたウォレット",
      advertida: "警告済み",
      expulsada: "追放済み",
      quitar: "解除（チームの誤り）",
      listaNegra: "ブラックリストの資金元",
      sacar: "外す（チームの誤り）",
      hecho: "完了しました。",
    },
    admin: "管理者ツール",
    ranking: {
      titulo: "ランキングを作る",
      nota:
        "最初のラウンドが始まります。ノミネートに14日、審査に7日です（暫定）。"
        + "短い名前は票に記録されるため、あとから変更できません。",
      comunidad: "コミュニティ",
      comunidadEjemplo: "ドラゴン",
      comunidadCorta: "コミュニティの短い名前",
      comunidadCortaEjemplo: "dragons",
      pregunta: "ランキングの質問",
      preguntaEjemplo: "いちばん恐れられているドラゴンは？",
      corto: "ランキングの短い名前",
      cortoEjemplo: "most-feared",
      descripcion: "説明（任意）",
      crear: "作成してノミネートを始める",
      comunidadMala: "コミュニティには、小文字の英字・数字・ハイフンでできた短い名前が必要です。",
      rankingMalo: "ランキングには、小文字の英字・数字・ハイフンでできた短い名前が必要です。",
    },
    nombrar: {
      titulo: "モデレーターを任命する",
      wallet: "ウォレット",
      motivo: "理由（任意・公開されます）",
      boton: "任命する",
      quitar: "モデレーターから外す",
    },
    pausa: {
      titulo: "ウォレットを一時停止する",
      nota: "一時停止中は、書き込み・ノミネート・報告ができず、モデレーターならモデレーションもできません。読むことはできます。モデレーターを一時停止できるのは管理者だけです。",
      wallet: "ウォレット",
      dias: "日数（0で一時停止を解除）",
      motivo: "理由（公開されます）",
      pausada: (n: number) => `${dias(n)}間、一時停止しました。`,
      quitada: "一時停止を解除しました。",
      guardar: "一時停止を保存する",
    },
  },

  /** La guía para crear una wallet de prueba. `{b:…}` va en negritas. Los
   * menús de Xaman se quedan en inglés, como salen en la app. */
  guia: {
    titulo: "ウォレットと初めての投票",
    descripcion:
      "初心者向けガイド：ウォレットとは何か、XRPLのTestnetでXamanを使って無料で作る方法、voteRankingで初めて投票する方法です。",
    entrada:
      "ブロックチェーンや暗号資産のことは何も知らなくて大丈夫です。ここでゼロから一歩ずつ説明します。"
      + "今の段階では、すべて練習用のネットワークで行われます。本物のお金は使わず、何も買う必要はありません。",
    palabras: {
      titulo: "まずは8つのことば",
      entrada: "このガイドやXamanで出てくることばです。意味はこうです。",
      lista: [
        {
          palabra: "ブロックチェーン",
          explicacion:
            "何千台ものコンピューターで共有している大きなノートです。書かれたことは消したり変えたりできず、"
            + "誰でも読めます。だから票でズルはできません。",
        },
        {
          palabra: "XRPL",
          explicacion: "voteRankingが使っているノートの名前で、XRP Ledgerのことです。そこで使うお金をXRPといいます。",
        },
        {
          palabra: "Testnet",
          explicacion:
            "XRPLの練習用コピーです。仕組みは同じですが、XRPはおもちゃのお金。価値はなく、無料でもらえます。",
        },
        {
          palabra: "ウォレット",
          explicacion:
            "あなたのデジタルのお財布です。XRPをしまっておき、署名ができます。{b:Xaman}はスマホ用の無料ウォレットアプリです。",
        },
        {
          palabra: "アドレス",
          explicacion:
            "ウォレットの公開の名前で、口座番号のようなものです。rの文字で始まります。人に見せても大丈夫です。",
        },
        {
          palabra: "秘密のキー",
          explicacion:
            "ウォレットのカギで、ウォレットを復元するときに使います。Xamanでは{b:シークレットナンバー}として、"
            + "6けたの数字が8行で表示されます。持っている人がウォレットを自由にできます。{b:絶対に誰にも見せないでください}。",
        },
        {
          palabra: "署名",
          explicacion:
            "スマホで「はい、私です」と伝えることです。票はすべてXamanで署名します。あなたの署名なしに、誰もあなたの代わりに投票できません。",
        },
        {
          palabra: "フォーセット（faucet）",
          explicacion: "テスト用XRPを無料でくれるページです。必要なときにひねる蛇口のようなものです。",
        },
      ],
    },
    pasos: {
      titulo: "6つのステップでウォレットを作る",
      lista: [
        "公式のアプリストアからスマホに{b:Xaman}をインストールします。無料です。",
        "Xamanを開いて新しいアカウントを作ります。遊び専用にして、本物のXRPが入ったアカウントは使わないでください。",
        "Xamanにシークレットナンバー（6けたの数字が8行）が表示されます。紙に書いて大切に保管してください。"
        + "{b:写真を撮ったり人に教えたりしないでください}。voteRankingもサポート担当も、それを尋ねることはありません。",
        "テストモードをオンにします。Xamanで{b:Settings}、{b:Advanced}の順に開き、{b:Developer mode}をオンにします。",
        "練習用ネットワークに切り替えます。{b:Home}で右上のネットワークボタンをタップし、{b:XRPL Testnet}を選びます。",
        "テスト用XRPをもらいます。{b:Home}で{b:Activate your account}、続けて{b:Activate account}をタップします。"
        + "すぐにおもちゃのXRP（ふつうは1,000）が入ります。表示されない場合は、アドレスをコピーして"
        + "{grifo:xrpl.orgのテスト用XRPフォーセット}を開き、{b:Testnet}を選んで{b:Get Test XRP}を押します。",
      ],
      nota:
        "メニューの名前が英語なのは、Xamanでそう表示されるからです。"
        + "違うところがあれば、{ayuda:Xamanの公式ヘルプ}に従ってください。",
    },
    voto: {
      titulo: "初めての投票",
      lista: [
        "voteRankingでランキングを開き、お気に入りの横にある{b:投票する}をタップします。",
        "{b:Xamanを接続する}をタップします。パソコンではQRコードが出るので、Xamanで読み取ります。スマホでは、ページからXamanが開きます。",
        "{b:無料票を…に入れる}を選びます。各シーズンの最初の1票は無料です。",
        "Xamanに署名する内容が表示されます。2つを確認してください：{b:XRPL Testnet}と表示されていること、"
        + "金額がごく小さいこと（無料票なら0.000001 XRP）。",
        "問題なければ、スライドして署名します。おかしいと思ったらキャンセルしてください。何も送られません。",
        "voteRankingに戻ります。まず{b:署名できました！}、数秒後に{b:投票が確定しました！}と表示されます。これで投票完了です！",
      ],
      pagado:
        "お気に入りをもっと応援したいときは、テスト用XRPで有料票を追加できます。"
        + "1票ごとに少しずつ高くなり、署名する前にページが値段を教えてくれます。",
    },
    cuidado: {
      titulo: "身を守る3つのルール",
      lista: [
        "秘密のキーはあなただけのものです。聞いてくる人がいたら、それはワナです。",
        "voteRankingにあなたのキーは見えません。見えるのはアドレスと、あなたが署名した票だけです。",
        "わかることだけに署名してください。Xamanに別のネットワークや金額が出たら、キャンセルします。",
      ],
    },
    dudas: {
      titulo: "よくある質問",
      lista: [
        {
          pregunta: "投票にお金はかかりますか？",
          respuesta:
            "どのランキングでも、シーズン最初の1票は無料で、あとから動かせます。2票目からはテスト用XRPで支払いますが、"
            + "お金としての価値はありません。1票は、誰に投票するかを書いたメモ付きの、Testnet上のごく小さな支払いです。"
            + "だから誰でも票を数えられます。",
        },
        {
          pregunta: "無料なのに、なぜXamanにXRPを送ると表示されるのですか？",
          respuesta:
            "票をノートに書き込むには、メモ付きの支払いとして届ける必要があるからです。"
            + "無料票はネットワークが受け付ける最小額の0.000001テスト用XRPと、同じくらい小さな手数料だけを送ります。",
        },
        {
          pregunta: "ウォレットなしでも見てまわれますか？",
          respuesta:
            "はい。ランキングもグラフも履歴も、何も接続せずに見られます。ウォレットを使うのは投票するときだけです。",
        },
        {
          pregunta: "スマホをなくしたらどうなりますか？",
          respuesta:
            "新しいスマホにXamanを入れて、シークレットナンバーでウォレットを復元します。数字がないと取り戻す方法はありません。"
            + "だから紙に書いておきます。",
        },
        {
          pregunta: "「s」で始まるキーを見ました。これは自分のキーですか？",
          respuesta:
            "秘密のキーは、アカウントを作った場所によって3つの形があります。Xamanでは6けたの数字が8行です。"
            + "xrpl.orgのフォーセットで新しいアカウントを作ると、「s」で始まるキーが表示されます。ほかのウォレットでは"
            + "12個か24個の単語です。Xamanでアカウントを作ったなら、あなたのキーはその数字です。フォーセットの「s」のキーは"
            + "別のアカウントのものです。どれも同じように大切に扱い、誰にも見せないでください。",
        },
        {
          pregunta: "voteRankingには、ウォレットの何が見えますか？",
          respuesta: "公開アドレス、署名した投票、そしてあなたが教えてくれた情報（ニックネームと年齢の範囲）です。鍵を見ることはありません。署名はXamanの中で行われます。",
        },
      ],
    },
    verRankings: "ランキングを見る",
  },

  /** La página de muestra de la identidad "Verbena". */
  identidad: {
    titulo: "アイデンティティ：Verbena",
    descripcion: "voteRankingの見た目と音：色、書体、ロゴ、サウンド、オリジナルのイラスト。",
    encabezado: "Verbena：voteRankingの見た目と音",
    entrada:
      "お祭りの夜。パペルピカド（メキシコの切り紙飾り）、旗飾り、そしてマリンバ。このページはアイデンティティの見本です。"
      + "ここで見えるもの、聞こえるものは、サイト全体で使っているものと同じです。",
    marca: {
      titulo: "ロゴ",
      nota: "パペルピカドの表彰台：上位3つの色をまとった3本のバーです。",
    },
    colores: {
      titulo: "色",
      nombres: {
        noche: "夜",
        noche2: "夜更け",
        papel: "紙",
        cempasuchil: "センパスーチル",
        turquesa: "ターコイズ",
        rosa: "ローズ",
        jacaranda: "ジャカランダ",
        lima: "ライム",
      },
      usos: {
        noche: "サイト全体の背景。",
        noche2: "上に開くもの：シートとお知らせ。",
        papel: "文字。",
        cempasuchil: "1位と、メインのボタン。",
        turquesa: "2位と、リンク。",
        rosa: "3位と、エラーのお知らせ。",
        jacaranda: "カードと、グラフの補助線。",
        lima: "うまくいったこと：署名済みの票、確定した票。",
      },
      graficas: "グラフの色",
      graficasNota: "候補にはそれぞれ、この10色の中からいつも同じ色が割り当てられます。",
      graficasEtiqueta: "グラフの10色",
    },
    letra: {
      titulo: "書体",
      titular: "決めるのはあなた",
      titularNota: "Bricolage Grotesque。詰まった太い字で、見出しと順位に使います。",
      texto: "好きなものの順位に投票しましょう。1票1票がブロックチェーンに刻まれ、誰でも見られます。",
      textoNota: "読む文字にはAtkinson Hyperlegible Next。どの文字もほかの文字と見間違えないように作られた書体です。",
    },
    sonido: {
      titulo: "サウンド",
      nota: "マリンバ、手拍子、シェイカー。すべてト長調です。音はブラウザの中で作っていて、音声ファイルはありません。",
    },
    sonidos: {
      nombres: {
        tocar: "ボタンを押す",
        cambiar: "表示を切り替える",
        sube: "順位が上がる",
        baja: "順位が下がる",
        firmado: "票に署名した",
        confirmado: "投票が確定した",
        masPeso: "重みのある票",
        muchoPeso: "とても重みのある票",
        cuentaAtras: "カウントダウン",
        ultimoPaso: "カウントダウンの最後の音",
        despedida: "テーマのお別れ",
        gracias: "応援へのお礼",
      },
      fiesta: "お祝いをフルで見る",
      despedida: "お別れを見る",
      gracias: "応援へのお礼を見る",
    },
    /** このページに出る各候補の名前(カタログは英語で保存)。 */
    nombres: {
      "mercury-planet": "水星",
      venus: "金星",
      earth: "地球",
      mars: "火星",
      jupiter: "木星",
      saturn: "土星",
      uranus: "天王星",
      neptune: "海王星",
      pluto: "冥王星(準惑星)",
      octopus: "タコ",
      "monarch-butterfly": "オオカバマダラ",
      axolotl: "アホロートル",
      "blue-whale": "シロナガスクジラ",
      hummingbird: "ハチドリ",
      sunflower: "ヒマワリ",
      dahlia: "ダリア",
      "lotus-flower": "ハスの花",
      watermelon: "スイカ",
      strawberry: "イチゴ",
      avocado: "アボカド",
      hydrogen: "水素",
      gold: "金",
      orion: "オリオン座",
      "milky-way": "天の川",
      jaguar: "ジャガー",
      jacaranda: "ジャカランダ",
      mole: "モーレ",
      mango: "マンゴー",
      blue: "青",
      spiral: "らせん",
      pi: "円周率 (π)",
      dragon: "ドラゴン",
      silence: "静けさ",
      spring: "春",
      friday: "金曜日",
      sunday: "日曜日",
      tardigrade: "クマムシ",
      raven: "ワタリガラス",
      elephant: "ゾウ",
      "golden-eagle": "イヌワシ",
      rose: "バラ",
      orchid: "ラン",
      poinsettia: "ポインセチア",
      banana: "バナナ",
      pineapple: "パイナップル",
      guava: "グアバ",
      pitaya: "ピタヤ",
      "montezuma-cypress": "メキシコヌマスギ",
      sequoia: "セコイア",
      baobab: "バオバブ",
      oak: "オーク",
      "weeping-willow": "シダレヤナギ",
      "olive-tree": "オリーブの木",
      "big-dipper": "北斗七星",
      cassiopeia: "カシオペヤ座",
      scorpius: "さそり座",
      "southern-cross": "南十字星",
      pleiades: "プレアデス星団",
      helium: "ヘリウム",
      carbon: "炭素",
      oxygen: "酸素",
      iron: "鉄",
      silver: "銀",
      "mercury-element": "水銀",
      silicon: "ケイ素",
      uranium: "ウラン",
      red: "赤",
      green: "緑",
      yellow: "黄色",
      purple: "紫",
      orange: "オレンジ",
      "mexican-pink": "メキシカンピンク",
      black: "黒",
      circle: "円",
      triangle: "三角形",
      square: "正方形",
      hexagon: "六角形",
      sphere: "球",
      fractal: "フラクタル",
      zero: "ゼロ",
      "number-e": "ネイピア数e",
      "golden-ratio": "黄金比（φ）",
      seven: "七",
      infinity: "無限大（∞）",
      "imaginary-unit": "虚数単位（i）",
      one: "一",
      "rain-on-the-roof": "屋根に降る雨",
      "ocean-waves": "海の波",
      "babys-laugh": "赤ちゃんの笑い声",
      "crackling-fire": "パチパチと燃える火",
      "birds-at-dawn": "夜明けの鳥のさえずり",
      "wind-in-the-trees": "木々を渡る風",
      "distant-bells": "遠くの鐘",
      summer: "夏",
      autumn: "秋",
      winter: "冬",
      "rainy-season": "雨季",
      monday: "月曜日",
      tuesday: "火曜日",
      wednesday: "水曜日",
      thursday: "木曜日",
      saturday: "土曜日",
      phoenix: "フェニックス",
      kraken: "クラーケン",
      minotaur: "ミノタウロス",
      griffin: "グリフォン",
      siren: "セイレーン",
      unicorn: "ユニコーン",
      "great-pyramid-of-giza": "ギザの大ピラミッド",
      "hanging-gardens-of-babylon": "バビロンの空中庭園",
      "colossus-of-rhodes": "ロドス島の巨像",
      "lighthouse-of-alexandria": "アレクサンドリアの大灯台",
      "temple-of-artemis": "アルテミス神殿",
      "statue-of-zeus": "オリンピアのゼウス像",
      "mausoleum-at-halicarnassus": "ハリカルナッソスのマウソロス霊廟",
      "tacos-al-pastor": "タコス・アル・パストール",
      pozole: "ポソレ",
      "chiles-en-nogada": "チレス・エン・ノガダ",
      tamales: "タマレス",
      paella: "パエリア",
      ramen: "ラーメン",
      "neapolitan-pizza": "ナポリピッツァ",
      ceviche: "セビーチェ",
      couscous: "クスクス",
      flan: "フラン",
      churros: "チュロス",
      "rice-pudding": "ライスプディング",
      "tres-leches-cake": "トレス・レチェス・ケーキ",
      baklava: "バクラヴァ",
      tiramisu: "ティラミス",
      "ice-cream": "アイスクリーム",
      c: "C",
      "c-plus-plus": "C++",
      lisp: "Lisp",
      fortran: "Fortran",
      cobol: "COBOL",
      assembly: "アセンブリ",
      ed: "ed",
      cvs: "CVS",
      "final-final-v2-folder": "「final_final_v2」フォルダ",
      tabs: "タブ",
      "two-spaces": "スペース2つ",
      "four-spaces": "スペース4つ",
      "eight-spaces": "スペース8つ",
      "off-by-one": "オフバイワンエラー",
      "null-pointer": "ヌルポインタ",
      "race-condition": "競合状態",
      "memory-leak": "メモリリーク",
      heisenbug: "ハイゼンバグ",
      "time-zones": "タイムゾーン",
      "works-on-my-machine": "「自分のマシンでは動く」",
      "buffer-overflow": "バッファオーバーフロー",
      "rubber-duck": "ラバーダックに説明する",
      "print-everywhere": "あちこちにprintを書く",
      debugger: "デバッガ",
      "sleep-on-it": "一晩寝かせる",
      "read-the-code": "落ち着いてコードを読む",
      "ask-a-colleague": "同僚に聞く",
      "rewrite-everything": "全部消して書き直す",
      coffee: "コーヒー",
      tea: "お茶",
      mate: "マテ茶",
      water: "水",
      horchata: "オルチャータ",
      "hot-chocolate": "ホットチョコレート",
      "energy-drink": "エナジードリンク",
      abacus: "そろばん",
      "jacquard-loom": "ジャカード織機",
      "analytical-engine": "解析機関",
      "turing-machine": "チューリングマシン",
      eniac: "ENIAC",
      transistor: "トランジスタ",
      "slide-rule": "計算尺",
      "euclids-algorithm": "ユークリッドの互除法",
      "sieve-of-eratosthenes": "エラトステネスのふるい",
      "binary-search": "二分探索",
      quicksort: "クイックソート",
      "dijkstras-algorithm": "ダイクストラ法",
      "fast-fourier-transform": "高速フーリエ変換",
      "gradient-descent": "勾配降下法",
      array: "配列",
      "linked-list": "連結リスト",
      "hash-table": "ハッシュテーブル",
      "binary-tree": "二分木",
      graph: "グラフ",
      stack: "スタック",
      heap: "ヒープ",
      "legacy-code": "「レガシーコード」",
      "deploy-on-friday": "「金曜日にデプロイします」",
      "small-change": "「ちょっとした変更です」",
      "got-five-minutes": "「5分だけいい？」",
      "it-works-dont-touch-it": "「動いてるから触るな」",
      "we-will-migrate": "「移行しよう」",
      "hash-function": "ハッシュ関数",
      "digital-signature": "デジタル署名",
      "merkle-tree": "マークルツリー",
      "elliptic-curve": "楕円曲線",
      "zero-knowledge-proof": "ゼロ知識証明",
      multisignature: "マルチシグ",
      "public-key-cryptography": "公開鍵暗号",
      "proof-of-work": "プルーフ・オブ・ワーク",
      "proof-of-stake": "プルーフ・オブ・ステーク",
      "validator-list-consensus": "バリデーターリストによる合意",
      "byzantine-fault-tolerance": "ビザンチン障害耐性",
      "proof-of-authority": "プルーフ・オブ・オーソリティ",
      "directed-acyclic-graph": "有向非巡回グラフ",
      hodl: "HODL",
      gm: "gm",
      wagmi: "WAGMI",
      "not-your-keys": "「自分の鍵でなければ、自分のコインではない」",
      wen: "「wen」",
      "few-understand": "「理解できる者は少ない」",
      "to-the-moon": "「月まで行け」",
      "lost-recovery-phrase": "リカバリーフレーズをなくす",
      "wrong-address": "間違ったアドレスに送る",
      "forgotten-destination-tag": "宛先タグを忘れる",
      "fake-site-signature": "偽サイトで署名する",
      "paying-more-in-fees": "送金額より高い手数料",
      "key-in-a-screenshot": "鍵をスクリーンショットに保存する",
    },
    imagenes: {
      titulo: "オリジナルのイラスト",
      nota: (n: number) =>
        `プロジェクトのオリジナルのイラストです。丸い窓のあるパペルピカドの紙のように描いています。これは最初の${n}点です。`,
    },
    emblemas: {
      titulo: "エンブレム",
      nota:
        "イラストがまだない候補には、エンブレムが付きます。同じ紙に、名前から生まれる花形の模様を切り抜いたものです。"
        + "同じ候補には、いつも同じエンブレムが付きます。",
    },
  },

  permanencia: {
    /** `{nombre}` es el candidato del que se habla y `{rival}` el que tiene enfrente. */
    rivalidad: {
      lider: (ventaja: number) => `{nombre}が首位です。{rival}に${votos(ventaja)}差をつけています。`,
      empate: (puesto: number, otros: number) => (otros === 1
        ? `{nombre}は{rival}と${lugar(puesto)}で並んでいます。1票で決まります。`
        : `{nombre}はほか${numero(otros)}候補と${lugar(puesto)}で並んでいます。1票で決まります。`),
      persigue: (faltan: number, puesto: number) =>
        `{nombre}は${lugar(puesto)}の{rival}まであと${votos(faltan)}です。`,
      fila: {
        lider: (ventaja: number) => `${votos(ventaja)}差でリード`,
        empate: "同率：1票で決まります",
        persigue: (faltan: number, puesto: number) => `${lugar(puesto)}まであと${votos(faltan)}`,
      },
      carrera: (faltan: number, puesto: number) =>
        `いちばんの接戦：{persigue}は${lugar(puesto)}の{lider}まであと${votos(faltan)}です。`,
      carreraEmpate: (puesto: number) => `${lugar(puesto)}は{a}と{b}が同率です。1票で決まります。`,
    },
    siguiente: {
      titulo: "続けて投票する",
      motivos: {
        tema: "このテーマの中でお気に入りを選ぶ",
        dimension: "同じランキングを別の観点で",
        region: "同じランキングの別の地域：そこでも無料票が1票あります",
        tendencia: (recientes: number) => (recientes > 0
          ? `急上昇：今週${votos(recientes)}`
          : "今週の急上昇"),
      },
      misVotos: "自分の票を見る",
      foro: "フォーラムで話す",
    },
    conversacion: {
      titulo: "会話",
      entrada: "このランキングについてフォーラムで話されていること。",
      vacia: "このランキングについての会話はまだありません。最初のひとつを始めてみませんか。",
      ver: "フォーラムで会話を見る",
      abrir: "会話を始める",
      sobre: "{ranking}についてのスレッド。",
      todo: "フォーラム全体を見る",
      ligado: "あなたのスレッドはこのランキングに結び付けられます。",
    },
    misVotos: {
      sancionada: "このウォレットは大勢のふりをしたため追放されたので、票は数えられません。",
      titulo: "自分の票",
      descripcion: "今シーズンの自分の票がどこにあるか、お気に入りの順位、前回の訪問からの変化が分かります。",
      entrada: "今シーズンの自分の票をひとつの場所で。お気に入りの順位と、順位が上がるまであと何票かが分かります。",
      enlace: "自分の票",
      sinWallet: "ウォレットを接続すると、自分の票がどこにあるか見られます。ランキングを見るだけなら不要です。",
      cargando: "あなたの票を探しています…",
      sinLector: "今は票を読み込めませんでした。少ししてからもう一度お試しください。",
      vacio: "今シーズンはまだ投票していません。各ランキングの最初の1票は無料です。",
      irARankings: "ランキングを見る",
      resumen: (rankings: number, vigentes: number) =>
        `${cuenta(rankings, "件")}のランキングに${votos(vigentes)}を入れています。`,
      temporada: (n: number) => `シーズン${n}`,
      candidato: (puesto: number, total: number) => `${lugar(puesto)}（${votos(total)}）`,
      empatado: (puesto: number, total: number) => `${lugar(puesto)}タイ（${votos(total)}）`,
      votar: "投票しに行く",
      cambios: {
        titulo: (hace: string) => `前回の訪問（${hace}）から`,
        subio: (de: number, a: number) => `{nombre}が${lugar(de)}から${lugar(a)}に上がりました。`,
        bajo: (de: number, a: number) => `{nombre}が${lugar(de)}から${lugar(a)}に下がりました。`,
        sumo: (n: number, puesto: number) => `{nombre}は${votos(n)}増えて、${lugar(puesto)}のままです。`,
        nada: (hace: string) => `前回の訪問（${hace}）から、お気に入りの順位に動きはありませんでした。`,
      },
      practica: "練習モード：この票はこのブラウザにだけ保存されます。",
      privacidad:
        "このページは、すでに公開されている情報、つまり各ランキングであなたのウォレットが入れている有効な票をまとめたものです。"
        + "前回の訪問からの変化はこのブラウザの中で比べ、どのサーバーにも保存しません。",
    },
  },

  /** El botón Apoyar y su página (docs/APOYO.md). */
  apoyo: {
    boton: "応援する",
    enlaceDelPie: "voteRankingを応援する",
    pagina: {
      titulo: "voteRankingを応援する",
      descripcion: "XRPLでの任意の支払いでvoteRankingを応援できます。今はTestnetで、お金としての価値がないテスト用XRPを使います。",
      entrada: "voteRankingは誰でも自由に使えます。気に入ったら、好きな金額でプロジェクトを応援できます。応援は任意で、票や有利な扱いを買うものではありません。",
    },
    panel: {
      titulo: "あなたの応援",
      elegir: "金額を選ぶ",
      otroMonto: "ほかの金額",
      campo: (moneda: string) => `ほかの金額（${moneda}）`,
      limites: (minimo: string, maximo: string) => `${minimo}から${maximo}まで。`,
      apoyar: (monto: string) => `${monto}で応援する`,
      conectar: "Xamanを接続する",
      conectarPractica: "練習用ウォレットを使う",
      conectando: "接続中…",
      paraApoyar: "応援するには、TestnetでXamanウォレットを接続してください。",
      deTestnet: "Testnetでは、価値のないテスト用XRPで応援します。",
      dePractica: "Xamanにまだ接続できないため、応援は練習になります。チェーンには何も送られません。",
      sinCuenta: "プロジェクトのアカウントがまだ設定されていないため、チェーンではまだ応援できません。",
      sinForma: "このネットワークには、まだ応援する方法がありません。",
      guia: "ウォレットがまだありませんか？テスト用の作り方はこちら",
    },
    problemas: {
      vacio: "金額を入力してください。",
      formato: "金額は数字だけで入力してください。例：2.5",
      minimo: (minimo: string) => `応援は${minimo}からです。`,
      maximo: (maximo: string) => `応援は${maximo}までです。`,
    },
    firma: {
      preparando: "署名リクエストを準備中…",
      conPractica: "練習用ウォレットで署名中…",
      enviada: "スマホのXamanに署名リクエストを送りました。ここからも開けます。",
      abre: "Xamanを開いて、応援の内容を確認してから署名してください。",
      abrir: "Xamanを開いて署名する",
      qr: "署名リクエストのQRコード",
      qrPie: "パソコンの場合：Xamanで読み取ってください。",
      esperando: "署名を待っています",
      cancelada: "署名をキャンセルしました。何も送られていません。",
      fallo: "応援に署名できませんでした。",
      sinFirma: "このウォレットでは、まだ応援に署名できません。",
    },
    gracias: {
      titulo: "応援ありがとうございます！",
      sello: "ありがとう",
      enviado: (monto: string) => `${monto}の応援に署名し、プロジェクトのアカウントに送りました。`,
      dePractica: (monto: string) => `${monto}の練習の応援でした。チェーンには何も送られていません。`,
      ver: "Testnetで取引を見る",
      otraVez: "もう一度応援する",
      volver: "ランキングを見る",
    },
    saber: {
      titulo: "知っておいてほしいこと",
      puntos: [
        {
          titulo: "応援は任意です",
          texto: "応援しても、どのランキングでも票や順位、有利な扱いは得られません。応援してもしなくても、あなたの1票の重さは同じです。",
        },
        {
          titulo: "誰でも見られます",
          texto: "応援はすべて、XRPL上でプロジェクトのアカウントに送られる公開の支払いです。誰でも確認できます。",
        },
        {
          titulo: "署名の前に確認を",
          texto: "チェーン上の支払いは取り消せません。ウォレットで金額をよく確認してください。",
        },
        {
          titulo: "今はテストです",
          texto: "今はTestnetです。ここのXRPにお金としての価値はなく、誰も本物のお金を受け取りません。",
        },
      ],
    },
    otras: {
      titulo: "ほかの応援の方法",
      texto: "今はTestnetのXRPで応援できます。今後、ほかの暗号資産や支払い方法も加えたいと考えています。",
      sinPagar: "お金を払わなくても応援できます。投票する、フォーラムでランキングを提案する、お気に入りをシェアする、どれも応援です。",
      votar: "投票しに行く",
      foro: "フォーラムへ",
    },
  },

  /** El formulario de contacto y su bandeja (docs/CONTACTO.md). */
  medicion: {
    aviso: {
      region: "計測についてのあなたの選択",
      titulo: "アルファ版の改善に協力してくれますか？",
      texto: "「はい」を選ぶと、開いたページと、投票やシェアをしたタイミングを数えます。IPアドレスは使わず、外部のサービスも使わず、90日後に削除します。",
      si: "はい、訪問を数えてください",
      no: "いいえ",
      mas: "数える内容",
    },
    eleccion: {
      titulo: "計測についてのあなたの選択",
      si: "「はい」を選びました。このブラウザだけが知るランダムなコードで訪問を数えています。",
      no: "「いいえ」を選びました。このブラウザからは何も数えません。",
      nada: "まだ選んでいません。「はい」を選ぶまで何も数えません。",
      bloqueado: "お使いのブラウザがトラッキングしないよう求めているため、確認もせず、何も数えません。",
      activar: "訪問を数える",
      retirar: "停止してデータを削除",
      borrando: "削除中…",
      borrado: "完了しました。数えるのをやめ、このブラウザが送った内容を削除しました。",
      sinBorrar: "数えるのはやめましたが、送信済みの内容を削除できませんでした。あとでもう一度試すか、お問い合わせから連絡してください。",
    },
  },
  alpha: {
    titulo: "voteRankingアルファ版へようこそ",
    descripcion: "一般公開の前にvoteRankingを試すご招待です。",
    entrada: "来てくれてありがとう！あなたは誰よりも先にvoteRankingを試す、数少ないファンの一人です。すべてXRPLのテストネットで動いています。投票は本物の記録ですが、XRPは価値のないテスト用のお金です。",
    probarTitulo: "試してほしいこと",
    probar: [
      "気になるランキングを選んで、無料の一票を入れてみてください。あとで動かせます。",
      "ウォレットにテスト用のXRPを入れて、有料の票を足してみてください。一票ごとに少しずつ高くなります。",
      "ランキングにコメントを残すか、フォーラムで話題を立ててみてください。",
      "気に入ったランキングを誰かにシェアしてみてください。",
    ],
    avisarTitulo: "不具合を教えてください",
    avisar: "うまく動かない、わかりにくい、遅いと感じたら、{contacto:お問い合わせ}から「不具合の報告」を選んで送ってください。画面に受付番号が表示されます。",
    medirTitulo: "訪問を数えてもいいですか？",
    medir: "何がうまくいっていて何がそうでないかがわかります。決めるのはあなたです。{privacidad:プライバシーのページ}でいつでも変えられます。",
    empezar: "ランキングへ",
    guia: "先にウォレットを準備する",
  },
  contacto: {
    pagina: {
      titulo: "お問い合わせ",
      descripcion:
        "ご自身のデータ、コンテンツの削除、取材、サイトの不具合について、voteRankingの運営に連絡できます。送信すると受付番号が表示されます。",
      entrada: "運営の対応が必要なご用件はこちらへ。メッセージは運営の担当者が直接読みます。",
    },
    antes: {
      titulo: "書く前に",
      foro: "アイデアや意見、新しいランキングの提案は{enlace:フォーラム}へどうぞ。",
      seguridad: "セキュリティの問題は非公開でお知らせください：{enlace:報告の方法}。",
    },
    formulario: {
      titulo: "メッセージを書く",
      motivo: "どんなご用件ですか？",
      motivos: {
        privacy: "自分のデータ",
        takedown: "コンテンツの削除",
        press: "取材・コラボレーション",
        support: "不具合の報告",
        other: "その他",
      },
      ayudas: {
        privacy: "voteRankingがチェーンの外で保存しているあなたのデータの開示・訂正・削除を求めるとき。",
        takedown: "著作権、商標、プライバシーを理由に、サイトから何かを削除してほしいとき。",
        press: "インタビュー、記事、コラボレーションのご提案に。",
        support: "サイトでうまく動かないところを知らせるとき。",
        other: "ほかの項目に当てはまらないご用件に。",
      },
      nombre: "お名前",
      correo: "メールアドレス",
      correoAyuda: "返信のためだけに使います。公開されません。",
      contenido: "どのコンテンツですか？",
      contenidoAyuda:
        "リンク、またはランキング名と候補名を書いてください。権利をお持ちの場合は、どの作品かをメッセージに書いてください。",
      mensaje: "メッセージ",
      faltan: (n: number) => `もう少し詳しく書いてください（あと${cuenta(n, "文字")}ほど）。`,
      suficiente: "これで十分です。さらに詳しく書いてもかまいません。",
      confirmo: "書いた内容が事実であり、実際の用件であることを確認します。",
      trampa: "この欄は空のままにしてください",
      guardamos:
        "対応のために、ここに書かれた内容と日付を保存します。トラッカーも外部サービスも使いません。",
      enviar: "メッセージを送信",
      enviando: "送信中",
      cerrado: "フォームは、サーバーが動き出したら開きます。あとでもう一度お試しください。",
      bandeja: "お問い合わせの受信箱を開く",
    },
    recibo: {
      sello: "受付済み",
      titulo: "メッセージを受け取りました",
      folio: "受付番号",
      copiar: "番号をコピー",
      copiado: "番号をコピーしました",
      recibidoEl: (fecha: string) => `${fecha}に受け付けました。`,
      guarda: "この番号を控えておいてください。次に連絡するとき、あなたのメッセージを特定できます。",
      sigue:
        "運営の担当者が読みます。voteRankingは小さなプロジェクトです。できるだけ早く返信しますが、期限のお約束はできません。",
      respuesta: (correo: string) => `返信が必要な場合は、${correo} にご連絡します。`,
      otro: "別のメッセージを書く",
      volver: "ホームに戻る",
    },
    errores: {
      error: "メッセージを送信できませんでした。もう一度お試しください。",
      offline: "接続がありません。インターネットを確認して、もう一度お試しください。",
      no_server: "いまサーバーが応答していません。少ししてからお試しください。",
      bad_data: "入力内容を確認してください。形式が正しくない項目があります。",
      bad_origin: "メッセージはvoteRankingからのみ送信できます。",
      bridge_only: "サーバーがメッセージを受け付けませんでした。数分後にもう一度お試しください。",
      bad_ticket: "フォームの有効期限が切れました。更新したので、もう一度送信してください。",
      too_fast: "少し早すぎたようです。メッセージを見直して、数秒後に送信してください。",
      trap: "メッセージを受け取れませんでした。ページを再読み込みして、もう一度お試しください。",
      bad_reason: "ご用件を選んでください。",
      bad_name: "お名前を2〜80文字で入力してください。",
      bad_email: "メールアドレスの形式ではないようです。確認してください。",
      bad_content: "削除してほしいコンテンツを書いてください。リンク、またはランキング名と候補名です。",
      too_short: "もう少し詳しく書いてください。メッセージに詳細が必要です。",
      too_long: "メッセージが長すぎます。最大4,000文字です。",
      not_confirmed: "内容が事実であることを確認するチェックを入れてください。",
      duplicate: "そのメッセージはすでに受け取っています。もう一度送る必要はありません。",
      rate_limited: "1日に送れるメッセージの上限に達しました。明日またお越しください。",
      contact_full: "今日はメッセージが多すぎます。明日お試しください。",
      busy: "受付番号を発行できませんでした。少ししてからお試しください。",
    },
    bandeja: {
      tituloDePagina: "お問い合わせの受信箱",
      titulo: "お問い合わせの受信箱",
      entrada: "お問い合わせフォームから届いたメッセージです。管理者だけが見られます。",
      soloAdmin: "この受信箱はサイトの管理者専用です。",
      filtros: { new: "新着", attended: "対応済み", discarded: "破棄", all: "すべて" },
      estados: { new: "新着", attended: "対応済み", discarded: "破棄" },
      acciones: { attended: "対応済みにする", discarded: "破棄する", new: "新着に戻す" },
      vacia: "ここにメッセージはありません。",
      contenido: "対象のコンテンツ",
      idioma: "ページの言語",
      responder: "メールで返信",
      mas: "古いものを見る",
      fallo: "受信箱を読み込めませんでした。",
    },
  },

  /** 各ランキングへのコメント（docs/COMENTARIOS.md）。フォーラムの中にあり、同じようにモデレートされます。 */
  comentarios: {
    titulo: "コメント",
    entrada: "このランキングについてのファンの声。やさしい言葉で。チームがモデレートしています。",
    vacia: "まだコメントはありません。最初のひとことをどうぞ。",
    cuenta: (n: number) => `コメント${numero(n)}件`,
    campo: "あなたのコメント",
    /** Debajo del campo. */
    ayuda: (maximo: number) => `${numero(maximo)}文字まで。すぐに公開され、だれでも読めます。`,
    quedan: (n: number) => (n < 0 ? `${numero(Math.abs(n))}文字オーバー` : `残り${numero(n)}文字`),
    publicar: "コメントする",
    publicando: "投稿中…",
    publicado: "コメントを投稿しました。",
    cerrados: "チームがこのランキングのコメントを一時的に締め切りました。これまでのコメントは残ります。",
    ocultos: "チームが確認のため、このランキングのコメントを非表示にしています。",
    despedida: "このランキングはお別れしたため、コメントは受け付けていません。",
    anteriores: "前のコメントを見る",
    cargando: "コメントを読み込み中…",
    compartir: "シェア",
    /** Para el lector de pantalla: el botón dice "Compartir" y esto dice qué. */
    compartirQue: "このコメント",
    enlace: "このコメントへのリンク",
    moderar: "コメント欄全体をモデレート",
    /** El texto que viaja con el enlace del comentario. */
    textoCompartido: (titulo: string) => `voteRankingの「${titulo}」へのコメント。`,
    /** El encabezado de la hoja de compartir. */
    sobre: (titulo: string) => `${titulo} へのコメント`,
    /** La página propia de cada comentario y su imagen de 1200 × 630. */
    pagina: {
      tituloDeRespaldo: "コメント",
      titulo: (titulo: string) => `${titulo} へのコメント`,
      dijo: "ファンのコメント",
      ver: "ランキングを見てコメントする",
      imagen: "シェア用の画像：{descargar:ダウンロード}",
      alt: (titulo: string) => `${titulo} へのコメントのカード`,
      pie: "voteRankingでコメントして投票しよう",
      noExiste: "見つかりません",
    },
  },

  teatro: {
    ceja: "今週いちばんの接戦",
    cejaCalma: "今週の勝負のようす",
    cejaEjemplo: "舞台を見せるための見本の勝負",
    notaEjemplo: "投票数は架空の見本です。投票が集まると、今週の本当の勝負がここに出ます。",
    conSonido: "音ありで見る",
    titulo: (a: string, b: string) => `${a} 対 ${b}`,
    donde: "「{r}」にて",
    lidera: (a: string, n: number) => `${a}が${numero(n)}票差でリードしています。`,
    cambios: (n: number, d: number) => `${d === 7 ? "この1週間" : `この${numero(d)}日間`}で順位が${numero(n)}回入れ替わりました。`,
    sinCambios: (d: number) => `${d === 7 ? "この1週間" : `この${numero(d)}日間`}、首位は変わっていません。`,
    llamado: "あなたの一票で決まるかもしれません。",
    calma: "今週は穏やかです。お祭りはありませんが、あなたの一票で変えられます。",
    entreFrases: "",
    votarPor: (x: string) => `${x}に投票する`,
    verRanking: "ランキング全体を見る",
    datoDiferencia: (_n: number) => "票差",
    datoCambios: (_n: number) => "回の首位交代",
    datoVotos: (d: number) => `票（${numero(d)}日間）`,
    saltar: "スキップ",
    otra: "もう一度見る",
    verFuncion: "ショーを見る",
    fiesta: "演出を調整",
    calidades: { completa: "フル", ligera: "ライト", quieta: "静止" },
    notas: {
      completa: "フル：照明と火花、ゆったり息づく余韻まで、ショーのすべてをお見せします。",
      ligera: "ライト：時間は半分、火花は控えめで、スポットライトと閃光はありません。",
      quieta: "静止：動きなしで結果だけを表示します。ショーはいつでも再生できます。",
    },
    menosMovimiento: "お使いの端末は動きを減らす設定になっています。",
    enPausa: "サイトのアニメーションは一時停止中です。",
    lienzo: { hoy: "今日", hace: (d: number) => (d === 7 ? "1週間前" : `${numero(d)}日前`) },
  },
  /** Lo que se ve en cada dibujo propio, para quien no lo ve (lib/imagenes.ts). */
  teatroPrueba: {
    titulo: "劇場（テスト）",
    entrada: "実際の投票が集まる前に確認できるよう、架空の対決でトップページの劇場を表示しています。名前と票数は本物ではなく、ここのボタンでは投票されません。",
    verComo: "表示",
    fiesta: "接戦",
    calma: "穏やかな週",
  },
  /** La página de prueba de las animaciones (/animations, lib/escenas). */
  escenasPrueba: {
    titulo: "アニメーション（テスト）",
    entrada: "サイトの大事な場面のための7つのオリジナルシーンを、お祭りの色で描きました。候補は見本の木で、票数は本物ではありません。",
    pausa: "このブラウザではアニメーションが一時停止中のため、各シーンは最後の場面を表示しています。ボタンで一度だけ再生できます。",
    ver: "再生",
    verDeNuevo: "もう一度",
    detener: "停止",
    escenas: {
      telon: { titulo: "ショーの始まり", texto: "オープニング：スポットライトと旗飾り、ロゴが柱ごとに伸び、宝石が現れ、名前が落ちてきて花火が上がります。" },
      voto: { titulo: "投票完了", texto: "投票用紙がひし形に折られて候補の柱へ飛び、柱が伸びてスタンプが押されます。" },
      "voto-pagado": { titulo: "パワー投票", texto: "有料の投票の場合：コインが届き、柱がさらに大きく伸びます。" },
      relevo: { titulo: "首位交代", texto: "2位が1位に追いついて抜き去り、ダイヤが新しい首位へ跳び移ります。" },
      podio: { titulo: "表彰台へ", texto: "3位が表彰台から降り、新しい候補が紙吹雪とともに上がります。" },
      nuevo: { titulo: "新しい候補", texto: "紙のちょうちんが降りてきて花びらのように開き、0票の候補カードが現れます。" },
      carrera: { titulo: "今週のレース", texto: "1週間分の票が棒グラフで抜きつ抜かれつし、最後に表彰台と投票の呼びかけで終わります。" },
    },
    lienzo: {
      nuevoPrimero: "新しい1位！",
      entraPodio: "表彰台へ！",
      votoListo: "投票完了！",
      votoPagado: "パワー投票！",
      votos: "票",
      nuevoCandidato: "新しい候補",
      llega: "ランキングに登場",
      carrera: "いちばん雄大な木",
      carreraSub: "順位を決めるのはファン",
      vota: "投票する",
      lema: SITIO.lema,
    },
    nombres: {
      ceiba: "セイバ",
      baobab: "バオバブ",
      sequoia: "セコイア",
      jacaranda: "ジャカランダ",
      "montezuma-cypress": "アウエウエテ",
      oak: "オーク",
      "weeping-willow": "シダレヤナギ",
      "olive-tree": "オリーブ",
    },
  },
  dibujos: {
    "mercury-planet": "星々の中に浮かぶ、灰色でクレーターだらけの水星。",
    venus: "雲の帯に包まれた、金色の金星。",
    earth: "緑の大陸と雲のある青い地球。そばに月。",
    mars: "白い極冠と小さな2つの月を持つ、赤い火星。",
    jupiter: "オレンジとクリーム色のしま模様に、大きなピンクの斑点がある木星。",
    saturn: "環に囲まれた、金色の土星。",
    uranus: "ほぼ縦に立った細い環を持つ、水色がかった緑の天王星。",
    neptune: "暗い斑点と細い雲のある、深い青の海王星。",
    pluto: "ハート形の明るい模様がある、砂色の冥王星。",
    octopus: "泡の中にいる、くるんと巻いた8本の腕を持つピンクのタコ。",
    "monarch-butterfly": "濃い色の翅脈と白い水玉のふちどりがある、オレンジ色の羽のオオカバマダラ。",
    axolotl: "羽根のようなえらを左右に広げて、にっこり笑うピンクのウーパールーパー。",
    "blue-whale": "波の上を泳ぎ、潮を吹くシロナガスクジラ。",
    hummingbird: "黄色い花にくちばしを向けた、のどがピンクの緑のハチドリ。",
    sunflower: "黄色い花びらと、種がぎっしり詰まった茶色い中心のヒマワリ。",
    dahlia: "花びらが幾重にも重なったピンクのダリア。",
    "lotus-flower": "水の上、葉の上に開いたピンクのハスの花。",
    watermelon: "種の見える半分のスイカと、そのとなりのひと切れ。",
    strawberry: "明るい色の種と緑のヘタが付いた、赤いイチゴ。",
    avocado: "種の入った半分のアボカド。",
    tardigrade: "コケの葉の上を歩く、8本の短い脚と小さな爪を持つ、ふっくらとした薄紫色のクマムシ。",
    jaguar: "ジャングルの葉の間から正面を向く、黒いロゼット模様と緑の目を持つ金色のジャガーの顔。",
    raven: "満月を背に枝にとまり、くちばしに小枝をくわえたワタリガラス。",
    elephant: "夕暮れのサバンナを歩く母ゾウと子ゾウ。",
    "golden-eagle": "雪山の上で翼を大きく広げたイヌワシ。",
    rose: "茎と葉、とげのついた、開いた赤いバラ。",
    orchid: "枝にしがみつく、ピンクと黄色の唇弁を持つ薄紫色のラン。",
    poinsettia: "星形の赤い葉と、中央に小さな黄色い花をつけたポインセチア。",
    mango: "赤く色づいた丸ごとのマンゴーと、黄色いさいの目に切ったもう一つのマンゴー。",
    banana: "丸ごとのバナナと、半分皮をむいたもう一本のバナナ。",
    pineapple: "緑の冠をつけた丸ごとのパイナップルと、金色の輪切り2枚。",
    guava: "丸ごとの緑のグアバと、割って種のあるピンク色の果肉が見えるもう一つのグアバ。",
    pitaya: "緑のうろこがある丸ごとのピンクのピタヤと、割って黒い種のある赤い果肉が見えるもう一つのピタヤ。",
    "montezuma-cypress": "月の下に立つ、巨大な幹と茂った樹冠を持つメキシコヌマスギ。",
    sequoia: "ずっと小さな木々の横にそびえ立つ、赤い幹のセコイア。",
    baobab: "夕日を背にした、太い幹と短い枝のバオバブ。",
    jacaranda: "花盛りで、地面に薄紫の花びらが散ったジャカランダ。",
    oak: "ターコイズ色の空を背にした、どんぐりをつけた樹冠の広いオーク。",
    "weeping-willow": "月の下、長い枝を水面に垂らしたシダレヤナギ。",
    "olive-tree": "ねじれた幹と銀色の葉を持つ、古いオリーブの木。",
    orion: "オリオン座の星図。肩に赤みがかった星、足に青白い星、ベルトに一列に並ぶ三つの星。",
    "big-dipper": "北斗七星の星図。ひしゃくの形に結ばれた七つの星。",
    cassiopeia: "カシオペヤ座の星図。W字形に結ばれた五つの明るい星。",
    scorpius: "さそり座の星図。上にはさみ、心臓に大きな赤い星、毒針へと丸まる長い尾。",
    "southern-cross": "南十字星の星図。十字形に並ぶ四つの明るい星と、より暗い五つ目の星。",
    pleiades: "プレアデス星団。やわらかな青いもやに包まれた、青白い星の密集。",
    "milky-way": "サボテンの立つ暗い丘の上、夜空を横切る天の川の明るい帯。",
    hydrogen: "輝く星の横にある、Hと記された周期表の水素のマス。",
    helium: "浮かび上がるピンクの風船の横にある、Heと記された周期表のヘリウムのマス。",
    carbon: "鉛筆とカットされたダイヤモンドを添えた、Cと記された周期表の炭素のマス。",
    oxygen: "炎と空気の泡を添えた、Oと記された周期表の酸素のマス。",
    iron: "金床とハンマーと火花を添えた、Feと記された周期表の鉄のマス。",
    gold: "輝く金塊を添えた、Auと記された周期表の金のマス。",
    silver: "古い手鏡を添えた、Agと記された周期表の銀のマス。",
    "mercury-element": "丸い液体金属のしずくを添えた、Hgと記された周期表の水銀のマス。",
    silicon: "砂の山とチップを添えた、Siと記された周期表のケイ素のマス。",
    uranium: "かすかに緑に光る岩を添えた、Uと記された周期表のウランのマス。",
    blue: "クリーム色の紙に飛び散った鮮やかな青の絵の具と、青に浸した絵筆。",
    red: "クリーム色の紙に飛び散った赤の絵の具と、赤に浸した絵筆。",
    green: "クリーム色の紙に飛び散った緑の絵の具と、緑に浸した絵筆。",
    yellow: "クリーム色の紙に飛び散った黄色の絵の具と、黄色に浸した絵筆。",
    purple: "クリーム色の紙に飛び散った紫の絵の具と、紫に浸した絵筆。",
    orange: "クリーム色の紙に飛び散ったオレンジの絵の具と、オレンジに浸した絵筆。",
    "mexican-pink": "クリーム色の紙に飛び散ったメキシカンピンクの絵の具と、メキシカンピンクに浸した絵筆。",
    black: "クリーム色の紙に飛び散った黒の絵の具と、黒に浸した絵筆。",
    circle: "方眼紙にきれいなターコイズ色の線で描かれ、中心と半径が示された円。",
    triangle: "方眼紙にきれいな金色の線で描かれた正三角形。",
    square: "方眼紙にきれいなピンクの線で描かれ、直角が示された正方形。",
    hexagon: "ハチの巣の中央にある、白い縁取りの金色の六角形。",
    spiral: "方眼紙に一本のきれいな薄紫の線で描かれたらせん。",
    sphere: "方眼紙の上の、やわらかなハイライトときれいな輪郭と影を持つ空色の球。",
    fractal: "枝がどんどん小さな枝へと繰り返される、シダの形をした緑のフラクタル。",
    zero: "空っぽの編みかごの横にある、大きな金色の0。",
    pi: "直径が示された円の横にある、大きなπ。",
    "number-e": "どんどん速く上昇する曲線の横にある、大きな文字e。",
    "golden-ratio": "正方形に分割され、らせんが通る黄金長方形の横にある、大きなφ。",
    seven: "二つの雲の上にかかる七色の虹の横にある、大きな7。",
    infinity: "夕日の中、地平線へと消えていく道の上にある、大きな∞。",
    "imaginary-unit": "矢印が4分の1回転する平面の横にある、大きな文字i。",
    one: "なめらかな石ひとつの横にある、大きな1。",
    "rain-on-the-roof": "雨の中の小さな家と、その屋根から立ちのぼる音の波。",
    "ocean-waves": "岸で巻いて砕ける波と、その横に描かれた音の波。",
    "babys-laugh": "幸せそうに目を閉じ、ほおを赤らめて笑う赤ちゃんと、両側の音の波。",
    "crackling-fire": "火の粉が舞い上がる夜のたき火と、両側の音の波。",
    "birds-at-dawn": "昇る朝日の前で枝にとまって歌う2羽の小鳥と、音の波。",
    silence: "朝日が映る夜明けの静かな湖と、ひとつの平らな音の波。",
    "wind-in-the-trees": "風にしなる2本の木と、葉の間に渦巻く突風と音の波。",
    "distant-bells": "緑の谷の遠くにある小さな鐘楼と、やさしく届く音の波。",
    spring: "ピンクの花に覆われた木の下に広がる、咲いたばかりの花畑。",
    summer: "高く輝く太陽、赤と白のパラソル、砂の上のボールがある浜辺。",
    autumn: "オレンジと赤の木々の間の、金色と赤みがかった落ち葉に覆われた小道。",
    winter: "窓が暖かな黄色に灯る小さな家のある、雪の夜の風景。",
    "rainy-season": "暗い雲と降り続く雨の下、水たまりのある青々とした野原。",
    monday: "赤い目覚まし時計の横にある、週の最初の日に印がついたカレンダーのページ。",
    tuesday: "半分線で消されたやることリストの横にある、週の2日目に印がついたカレンダーのページ。",
    wednesday: "頂上に旗が立つ丘の横にある、週の真ん中の日に印がついたカレンダーのページ。",
    thursday: "湯気の立つカップと時計の横にある、週の4日目に印がついたカレンダーのページ。",
    friday: "カラフルな紙テープと紙吹雪の横にある、週の5日目に印がついたカレンダーのページ。",
    saturday: "ボールと自転車の横にある、週の6日目に印がついたカレンダーのページ。",
    sunday: "朝食の用意が整ったテーブルの横にある、週の最後の日に印がついたカレンダーのページ。",
    dragon: "月の下、丘の上で翼を広げて立つ赤いドラゴン。",
    phoenix: "灰の巣から舞い上がる、燃える翼を大きく広げた火の鳥。",
    kraken: "小さな帆船を囲むように海からそびえる、巨大な紫の触手。",
    minotaur: "円形の迷宮の中心にいる、人間の体に雄牛の頭を持つ小さな姿。",
    griffin: "ライオンの体とワシの頭を持ち、翼を掲げた横向きのグリフォン。",
    siren: "夕暮れの岩に座るターコイズ色の魚の尾を持つセイレーンと、遠くの船。",
    unicorn: "花いっぱいの森の空き地にいる、金色の角と薄紫のたてがみの白いユニコーン。",
    "great-pyramid-of-giza": "夕暮れの大ピラミッドと、その後ろの2つの小さなピラミッド、砂漠を横切る小さな隊商。",
    "hanging-gardens-of-babylon": "階段のように積み重なり、垂れ下がるつると花に覆われた石のテラス。上にはヤシの木、横には滝。",
    "colossus-of-rhodes": "港の入り口に脚を開いて立つ巨大な青銅像と、その下を進む小さな船。",
    "lighthouse-of-alexandria": "頂上の火が夜の海に光を放つ、3層の高い石造りの灯台。",
    "temple-of-artemis": "2本の糸杉の間に立つ、列柱と三角形の破風を持つ白い大理石のギリシャ神殿。",
    "statue-of-zeus": "神殿の中で笏を持ち玉座に座る、金と象牙の巨大な像。",
    "mausoleum-at-halicarnassus": "石の基壇、列柱の輪、青銅の戦車をいただく階段状の屋根を持つ高い墓。",
    mole: "ゴマをふった濃い色のモーレと赤い米の皿を上から見たところ。",
    "tacos-al-pastor": "パイナップル、玉ねぎ、パクチーをのせたタコス・アル・パストール3つと、半分に切ったライムを上から見たところ。",
    pozole: "ホミニー、レタス、ラディッシュ、オレガノ入りの赤いポソレを盛った土器の器を上から見たところ。",
    "chiles-en-nogada": "白いクルミソースをかけ、赤いザクロの実とパセリを添えた緑のチレを上から見たところ。",
    tamales: "トウモロコシの皮の上で開かれた、赤と緑の具入りのタマレス3つを上から見たところ。",
    paella: "エビ、ムール貝、グリーンピース、レモン入りの大きな鍋のパエリアを上から見たところ。",
    ramen: "麺、半分に切った卵、チャーシュー、ネギ、海苔のラーメンと箸を上から見たところ。",
    "neapolitan-pizza": "チェック柄の布の上の、ふっくら焦げた縁にトマト、モッツァレラ、バジルをのせたナポリピッツァを上から見たところ。",
    ceviche: "白身魚、紫玉ねぎ、トマト、パクチーのセビーチェの皿と、半分に切ったライムを上から見たところ。",
    couscous: "ニンジン、ズッキーニ、ひよこ豆を星形に並べたクスクスの大きな土器の皿を上から見たところ。",
    flan: "側面からキャラメルが皿へと垂れる、金色のフラン。",
    churros: "湯気の立つホットチョコレートの横の皿にのった、砂糖をまぶしたチュロス。",
    "rice-pudding": "シナモンスティックとレーズンを添えた、シナモンをふったライスプディングの器。",
    "tres-leches-cake": "牛乳の小さな水たまりに置かれた、ホイップクリームといちごをのせたしっとりしたトレス・レチェス・ケーキ。",
    baklava: "緑のピスタチオをのせた、ひし形の金色の層状バクラヴァ。",
    tiramisu: "ココアをふったコーヒーとクリームの層の四角いティラミスと、スプーン。",
    "ice-cream": "ウエハースとさくらんぼを添えた、ガラスのカップに入ったピンク、ミント、チョコレートのアイス3すくい。",
    c: "上部にきれいな段が刻まれた、彫りかけの花崗岩の塊に置かれた鋼のノミ。",
    "c-plus-plus": "時代の異なる塔を持ち、ひとつの塔に足場がかかり、クレーンがまだ建設を続けるゴシック大聖堂。",
    lisp: "大きいものから小さいものへ一列に並んだ5体の入れ子人形。",
    fortran: "定規と、等圧線と前線の描かれた天気図の横にあるパンチカードの束。",
    cobol: "事務用スタンプとスタンプ台の横で、机の上に開かれた古い帳簿。",
    assembly: "ピンセットが小さなチップを置く様子を虫眼鏡越しに見た回路基板。",
    ed: "疑問符とカーソルだけが表示された、ほとんど空のターミナル画面。",
    cvs: "黄ばんだカードでいっぱいの引き出しがひとつ引き出された、古い木製のカード目録。",
    "final-final-v2-folder": "ほとんど同じに見えるフォルダでぎっしりのパソコン画面。",
    tabs: "レベルごとに矢印ひとつでインデントが示された、色付きのコードブロックの列。",
    "two-spaces": "レベルごとに小さな点2つの短いインデントがある、色付きのコードブロックの列。",
    "four-spaces": "レベルごとに小さな点4つの中くらいのインデントがある、色付きのコードブロックの列。",
    "eight-spaces": "レベルごとに小さな点8つのとても広いインデントがある、色付きのコードブロックの列。",
    "off-by-one": "6本指の手を挙げて数える小さな緑のモンスター。上には6個のボールが入った5つの枠が並び、最後の1個が転がり落ちていく。",
    "null-pointer": "床に空いた真っ黒な穴を指さす、青白くほとんど透けた小さなモンスター。",
    "race-condition": "同じ狭い戸口に並んで挟まった、そっくりな2匹の小さなモンスター。",
    "memory-leak": "穴の空いたバケツの形をして、水たまりにしずくを垂らす小さなモンスター。",
    heisenbug: "虫眼鏡の下で、いくつものかすかな分身へと薄れていくぼやけた小さなモンスター。",
    "time-zones": "違う時刻を示す5つの時計を背負い、半分は昼の空、半分は夜の空の下にいる小さなオレンジのモンスター。",
    "works-on-my-machine": "緑のチェックマークが映る1台のパソコンを抱きしめる、笑顔の小さなピンクのモンスター。",
    "buffer-overflow": "小さすぎるグラスからあふれ出る、大きなライム色の小さなモンスター。",
    "rubber-duck": "机の上の黄色いラバーダックに説明しながら画面を指さす人。",
    "print-everywhere": "パンくずのように小さな明るいメッセージが曲がりくねって横切る、暗いコード画面。",
    debugger: "一時停止したプログラムを懐中電灯で照らす人。ひとつのブロックに小さな虫が隠れている。",
    "sleep-on-it": "電源の切れたパソコンの横で夜に眠る人と、その頭上で光る電球。",
    "read-the-code": "湯気の立つマグを横に、印刷されたコードを落ち着いて読む白髪の人。",
    "ask-a-colleague": "同じ画面を見る2人の後ろ姿。ひとりがハイライトされた行を指さしている。",
    "rewrite-everything": "丸めた紙があふれるごみ箱の横、机の上の巨大な白紙。",
    coffee: "キーボードの横の、受け皿にのった湯気の立つコーヒー。",
    tea: "ティーバッグのひもとタグ、レモンの輪切りが入ったお茶のカップと、その横のキーボード。",
    mate: "金属のストローを挿したマテ茶の器と背の高い魔法瓶、その横のキーボード。",
    water: "キーボードの横の、透明なグラスに入った水。",
    horchata: "氷、シナモンパウダー、シナモンスティック入りの背の高いグラスのオルチャータと、その横のキーボード。",
    "hot-chocolate": "キーボードの横で湯気を立てる、泡たっぷりのホットチョコレートの赤いマグ。",
    "energy-drink": "夜の机の上で画面に照らされた、ブランドのない無地の開いた缶と、その横のキーボード。",
    abacus: "5本の軸に色付きの玉がついた、版画風の木のそろばん。",
    "jacquard-loom": "パンチカードのジグザグの鎖と、模様入りの布が出てくる版画風の織機。",
    "analytical-engine": "真鍮の歯車が柱状に積み重なった版画風の機械。",
    "turing-machine": "点の入ったマスが続く終わりのないテープと、ひとつのマスを読む赤いヘッドの版画風の絵。",
    eniac: "光る真空管、つまみ、垂れ下がるケーブルでいっぱいのパネルが並ぶ版画風の部屋。",
    transistor: "3本の脚を持つ小さなトランジスタを版画風に描いたクローズアップ。",
    "slide-rule": "中央の滑尺を引き出し、赤い線の入ったガラスのカーソルがついた版画風の計算尺。",
    "euclids-algorithm": "長い棒と短い棒の2本。長い方が何度も切り詰められ、やがて両方が同じ長さになる。",
    "sieve-of-eratosthenes": "ほとんどが線で消され、素数のマスが色鮮やかに光るマス目。",
    "binary-search": "並べられた点の列が何度も半分に分けられ、最後に光る点がひとつだけ残る。",
    quicksort: "金色のピボットを境に分けられた高さの違う棒。左に短い青い棒、右に高いピンクの棒。",
    "dijkstras-algorithm": "点と道の地図の上で、緑からピンクへの最短経路が金色に光る。",
    "fast-fourier-transform": "複雑な白い波が、3つの単純な色付きの波に分かれる。",
    "gradient-descent": "金色のボールが斜面を一歩ずつ転がり、谷底へと向かう。",
    array: "横に並んだ色付きの箱の列。それぞれの位置が下に記されている。",
    "linked-list": "矢印で結ばれた別々の色付きの箱。それぞれ次を指し、最後の箱は何も指していない。",
    "hash-table": "鍵が歯車付きのじょうごを通り、列の中の光るひとつの枠へまっすぐ落ちる。",
    "binary-tree": "それぞれの箱が2つに枝分かれする箱の木。",
    graph: "あらゆる方向に線で結ばれた色付きの点。",
    stack: "積み重なった色付きの箱と、出し入れは一番上だけだと示す矢印。",
    heap: "値を示すゲージ付きの箱の木。一番満ちた箱が頂上にある。",
    "legacy-code": "嵐の雲の下の吹き出しに、クモの巣だらけのほこりっぽい古い箱。",
    "deploy-on-friday": "嵐の雲の下の吹き出しに、5日目に×がついたカレンダーと飛び立つロケット。",
    "small-change": "嵐の雲の下の吹き出しで、小さなドミノがどんどん大きくなるドミノの列を倒し始める。",
    "got-five-minutes": "嵐の雲の下の吹き出しに、細い一切れが示され、何周も余分ならせんに包まれた時計。",
    "it-works-dont-touch-it": "嵐の雲の下の吹き出しに、ぐらぐらと積まれたバランス石と「触るな」の手の標識。",
    "we-will-migrate": "嵐の雲の下の吹き出しに、引っ越しの段ボールの山と新しい家への矢印。",
    "hash-function": "長い色とりどりの文字列がじょうごに流れ込み、小さな金色の指紋になって出てくる。",
    "digital-signature": "ある鍵で赤い封蝋をされ、別の鍵で緑のチェックマークをつけて確認されるメッセージ。",
    "merkle-tree": "下の8つの小さな箱が2つずつ段ごとに結ばれ、頂上で輝くひとつのルートの箱になる。",
    "elliptic-curve": "マス目の上のなめらかな曲線。2つのピンクの点を通る直線が3つ目の金色の点を見つける。",
    "zero-knowledge-proof": "奥に秘密の扉がある輪の形の洞窟。見張り役が頼んだ側からひとりが出てくる。",
    multisignature: "3つの色付きの錠前と、それぞれに合う3本の鍵がついた重い木の扉。",
    "public-key-cryptography": "開いた南京錠が別の人のもとへ旅立ち、その鍵は家の金庫に残る。",
    "proof-of-work": "パズルのピースの4つのグループ。最初に完成させたグループが金色のブロックを提案する。",
    "proof-of-stake": "金色のブロックの下で、4つのノードがガラスの壺にコインを入れる。",
    "validator-list-consensus": "チェック済みのリストを持つ4つのノードが、中央のひとつの金色のチェックマークに合意する。",
    "byzantine-fault-tolerance": "城壁都市を囲む色とりどりのテントが互いに伝令を送る。灰色の2つはうそをつくが、残りはそれでも合意する。",
    "proof-of-authority": "名札をつけた3人が一列に並び、1本のペンを回しながら順番に署名する。",
    "directed-acyclic-graph": "常に前へ進み決して戻らない矢印で結ばれた点の網。",
    hodl: "れんがの壁に光る、コインをぎゅっと握る両手のネオンサイン。",
    gm: "れんがの壁に光る、昇る太陽と湯気の立つカップのネオンサイン。",
    wagmi: "れんがの壁に光る、手をつなぐ5人のネオンサイン。",
    "not-your-keys": "れんがの壁に光る、コインとつながった鍵のネオンサイン。",
    wen: "れんがの壁に光る、砂時計と巨大な疑問符のネオンサイン。",
    "few-understand": "れんがの壁で、暗く消えたたくさんの人影の中にひとつだけ光るネオンの人影。",
    "to-the-moon": "れんがの壁に光る、月へ向かって飛ぶロケットのネオンサイン。",
    "lost-recovery-phrase": "大きく引き出されたたんすを探し回る人と、床一面に散らばる紙。",
    "wrong-address": "緑の郵便受けを通り過ぎ、間違った赤い郵便受けへまっすぐ飛んでいく小包。",
    "forgotten-destination-tag": "同じ扉がたくさん並ぶ建物の前にある、ラベルが白紙の小包。",
    "fake-site-signature": "そっくりな2つの扉。2つ目の扉の陰から仮面がのぞいている。",
    "paying-more-in-fees": "小さなコイン1枚だけを運ぶ巨大なトラック。",
    "key-in-a-screenshot": "日常の写真が並ぶスマホのギャラリー。赤で囲まれた1枚に鍵が写っている。",
  },
};
