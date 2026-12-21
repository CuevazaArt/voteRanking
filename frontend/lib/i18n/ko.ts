// Todos los textos de la web en coreano (한국어). Es un BORRADOR: tuvo una pasada
// de pulido el 15 de diciembre de 2026, pero todavía no lo ha revisado una persona
// nativa. Misma forma que es.ts (el diccionario de origen).
//
// La voz: 해요체, amable y cercana, como una app coreana para fans.
// El coreano no tiene plural: los números llevan contador (1표, 3위, 2일).
// Las partículas que dependen de la última letra (이/가, 을/를, 은/는, (으)로)
// no se pegan a datos que llegan de fuera (nombres, títulos): la frase se arma
// para no necesitarlas, o usa una partícula que no cambia (에, 의, 도, 까지).
// "표" es voto aquí; para una tabla se dice "테이블", para que no se confundan.
import type { Textos } from "./es.ts";

const LOCALIDAD = "ko-KR";
const numero = (n: number) => n.toLocaleString(LOCALIDAD);
/** Un número con su contador pegado: "1,234표", "3명". */
const cuenta = (n: number, contador: string) => `${numero(n)}${contador}`;
const votos = (n: number) => cuenta(n, "표");
const lugar = (n: number) => `${n}위`;
const dias = (n: number) => cuenta(n, "일");
const horas = (n: number) => cuenta(n, "시간");
const minutos = (n: number) => cuenta(n, "분");
const segundos = (n: number) => cuenta(n, "초");
const SITIO = {
  nombre: "voteRanking",
  lema: "좋아하는 것을 다 함께, 실시간으로 랭킹하세요.",
  /** El título de la pestaña del navegador en la portada. */
  titulo: "voteRanking: 좋아하는 것을 다 함께, 실시간으로 랭킹하세요.",
  descripcion:
    "팬들의 투표로 만드는 랭킹이에요. 누구나 볼 수 있고, 언제나 열려 있고, 영원히 남아요. "
    + "좋아하는 것들의 순위를 직접 정해 보세요. 모든 표는 XRPL에 기록돼요.",
};

export const KO: Textos = {
  /** Con qué reglas se escriben los números y las fechas. */
  localidad: LOCALIDAD,

  sitio: SITIO,

  comun: {
    numero,
    votos,
    /** Lo que sigue a un número que se anima aparte: "12" + "표". */
    unidadDeVotos: (_n: number): string => "표",
    /** "3위". */
    lugar,
    /** En coreano "3위" ya lo dice todo. */
    lugarLargo: (n: number) => lugar(n),
    rankings: (n: number) => `랭킹 ${cuenta(n, "개")}`,
    cargando: "불러오는 중…",
    punto: " · ",
  },

  tiempo: {
    dias,
    horas,
    minutos,
    segundos,
    menosDeUnMinuto: "1분 미만",
    menosDeUnDia: "하루 미만",
    haceUnMomento: "방금 전",
    haceMinutos: (n: number) => `${minutos(n)} 전`,
    haceHoras: (n: number) => `${horas(n)} 전`,
    ayer: "어제",
    /** La fecha llega ya escrita ("2027년 1월 3일") y no necesita nada más. */
    elDia: (fecha: string) => `${fecha}`,
    rango: (inicio: string, fin: string) => `${inicio} ~ ${fin}`,
    sinFin: (inicio: string) => `${inicio}부터, 종료일 미정`,
    utc: (fecha: string, local: string | null) => (local ? `${fecha} (UTC, 현지 시간: ${local})` : `${fecha} (UTC)`),
  },

  /** La cuenta regresiva al cierre de la temporada (components/CierreDeTemporada.tsx). */
  cierre: {
    /** Mientras el navegador dice la hora. */
    temporada: (n: number) => `시즌 ${n} 진행 중`,
    /** `tiempo` llega ya escrito: "69 días", "6 días y 23 horas". */
    faltan: (n: number, tiempo: string) => `시즌 ${n} 마감까지 ${tiempo} 남았어요`,
    /** Junta las dos medidas de `tiempo`. */
    y: (a: string, b: string) => `${a} ${b}`,
    /** Con la fecha exacta ya escrita, en UTC y en la hora de quien visita. */
    fecha: (fecha: string) => `마감: ${fecha}`,
    cerrada: (n: number) => `시즌 ${n}이(가) 끝났어요. 모든 투표에 감사해요.`,
    teEspera: "무료 표가 아직 당신을 기다리고 있어요.",
    /** En la última hora. */
    margen: "표는 네트워크가 확인한 시각을 기준으로 세요. 몇 분 여유를 두고 투표하세요.",
    /** En "Mis votos": en cuántos rankings no ha usado su voto gratis. */
    porVotar: (n: number) => `랭킹 ${numero(n)}개가 아직 무료 표를 기다리고 있어요.`,
    elegir: "하나 고르기",
  },

  cabecera: {
    saltar: "본문으로 건너뛰기",
    inicio: "voteRanking 홈",
    principal: "주 메뉴",
    /** Los enlaces principales, en el orden en que se muestran. */
    navegacion: {
      tendencias: "트렌드",
      rankings: "랭킹",
      red: "은하",
      buscar: "검색",
      foro: "심사위원실",
      guia: "지갑 가이드",
    },
    sonido: "소리",
    ambiente: "소리와 애니메이션",
    encenderSonido: "소리 켜기",
    apagarSonido: "소리 끄기",
    sonidoEncendido: "소리 켜짐",
    sonidoApagado: "소리 꺼짐",
    animaciones: "애니메이션",
    pausarAnimaciones: "애니메이션 일시정지",
    reanudarAnimaciones: "애니메이션 다시 재생",
    animacionesEnPausa: "애니메이션 일시정지됨",
    animacionesEnMarcha: "애니메이션 재생 중",
  },

  idioma: {
    boton: "언어",
    elegir: "언어 선택",
    actual: "현재 언어",
  },

  pie: {
    prototipoFuerte: "XRPL Testnet에서만 운영하는 실험용 프로토타입이에요.",
    prototipo: "실제 돈은 쓰지 않아요. 보증 없이 있는 그대로 제공돼요. 판매 권유도, 내기도, 투자도 아니에요.",
    marcas:
      "voteRanking은 랭킹에 나오는 캐릭터, 작품, 브랜드의 권리자와 아무 관계가 없어요. "
      + "이름은 팬들의 의견을 나타내는 데만 쓰고, 공식 이미지는 라이선스를 받은 경우에만, "
      + "팬아트는 언제나 팬아트로 밝혀서 써요.",
    identidad: "voteRanking의 모습과 소리",
    contacto: "문의",
  },

  indicativos: {
    titulo: "voteRanking이 사는 곳",
    estados: { prueba: "테스트 네트워크(Testnet)에서 운영 중", proximamente: "곧 지원 예정" },
    xrpl: "{nombre} 위에서 돌아가요",
    xamanActivo: "투표 서명은 {nombre}에서 해요",
    xamanPendiente: "{nombre} 서명",
    aviso:
      "이름과 로고는 각 프로젝트의 것이며, voteRanking이 어디에서 돌아가는지 알리기 위해서만 실었어요. "
      + "후원, 제휴, 소속 관계는 없어요.",
    emblemaXrp: {
      alt: "XRP 글자가 들어간 voteRanking 엠블럼",
      nota: "XRP 글자가 들어간 엠블럼은 voteRanking이 직접 그린 그림으로, XRP 심벌이 아니에요.",
    },
  },

  noEncontrado: {
    titulo: "페이지를 찾을 수 없어요",
    texto: "아직 없는 랭킹이거나 주소가 잘못됐을 수 있어요. 여기서 찾아보세요:",
    volver: "홈으로 돌아가기",
  },

  portada: {
    inicio: {
      titulo: SITIO.lema,
      entrada:
        "여기서는 여러분이 심사위원이에요. 좋아하는 것들의 순위에 투표하세요. 모든 표는 블록체인에 기록되어 "
        + "누구나 볼 수 있어요. 둘러보는 데는 지갑이 필요 없어요. 투표할 때만 필요해요.",
    },

    granRanking: {
      /** Solo si el lector no manda el título del gran ranking. */
      tituloDeRespaldo: "그랜드 랭킹",
      resumen:
        "이 목록의 주제 하나하나가 온전한 랭킹이에요. 가장 마음이 가는 주제에 투표하세요. "
        + "맨 위에서 끝나는 주제가 시즌 우승이에요.",
      total: (n: number, temporada: number | null | undefined) =>
        temporada ? `시즌 ${temporada} · ${votos(n)}` : votos(n),
      /** En la fila de un tema: quién va primero en su ranking, con enlace al ranking. */
      lider: "{ranking}: 지금 1위는 {lider}",
      sinVotos: "{ranking}: 아직 표가 없어요",
      /** Lo que se anuncia cuando el gran ranking se mueve. */
      fiesta: {
        finDeTemporada: "시즌이 끝났어요",
        nuevoLider: (nombre: string) => `${nombre}, 1위로 올라섰어요`,
        hito: (n: number) => `그랜드 랭킹 ${votos(n)} 돌파`,
        subio: (nombre: string, puesto: number) => `${nombre}, ${lugar(puesto)}로 올라섰어요`,
        racha: "그랜드 랭킹에 표가 몰리고 있어요",
      },
    },

    despedida: {
      titulo: "작별 인사",
      resumen: "그랜드 랭킹을 떠난 주제들이에요. 한 표 한 표 모두 고마웠어요.",
      /** En la fila de un tema que se va: lo que falta, con las dos medidas más grandes. */
      cuentaAtras: (d: number, h: number, m: number, s: number) => {
        const partes = [[d, dias], [h, horas], [m, minutos], [s, segundos]] as const;
        const desde = partes.findIndex(([n]) => n > 0);
        if (desde < 0) return "지금 작별해요";
        const dichas = partes.slice(desde, desde + 2).filter(([n]) => n > 0).map(([n, decir]) => decir(n));
        return `작별까지 ${dichas.join(" ")}`;
      },
      /** Para quien llega a la fila: por qué tiene cuenta atrás. */
      porQue: "이 주제의 랭킹이 모두 보관됐어요. 아직은 투표할 수 있어요.",
      adios: (nombre: string) => `또 만나요, ${nombre}`,
      cierre: (puesto: number | null, n: number) =>
        puesto ? `최종 ${lugar(puesto)}, ${votos(n)}로 작별했어요.` : `${votos(n)}로 작별했어요.`,
      /** Lo que oye quien usa lector de pantalla cuando empieza la fiesta de despedida. */
      aviso: (nombres: string[]) =>
        `그랜드 랭킹과 작별했어요: ${nombres.length === 1 ? nombres[0] : nombres.join(", ")}.`,
    },

    tendencias: {
      titulo: "이번 주 트렌드",
      resumen: "지금 가장 활발하게 움직이는 랭킹이에요. 최근 표일수록, 투표한 팬이 여럿일수록 더 크게 반영돼요.",
      vacio: "아직 트렌드가 없어요. 이번 주에는 아무도 투표하지 않았어요. 랭킹을 골라 첫 표를 던져 보세요.",
      podio: "현재 시상대",
      carrusel: {
        /** Cómo se llaman el carrusel y cada una de sus láminas para un lector de pantalla. */
        rol: "캐러셀",
        lamina: "슬라이드",
        /** "6개 중 2번째: 최고의 행성". */
        posicion: (i: number, total: number, titulo: string) => `${total}개 중 ${i}번째: ${titulo}`,
        ver: (i: number, titulo: string) => `${i}번 보기: ${titulo}`,
        anterior: "이전 트렌드",
        siguiente: "다음 트렌드",
        pausar: "멈추기",
        reanudar: "다시 재생",
        pausarCarrusel: "캐러셀 멈추기",
        reanudarCarrusel: "캐러셀 다시 재생",
        elegir: "트렌드 선택",
        notaQuieta:
          "애니메이션이 일시정지되어 있어서 캐러셀이 저절로 넘어가지 않아요. 화살표나 점을 눌러 넘겨 보세요.",
        notaEnMarcha: (s: number) =>
          `인기가 높은 트렌드일수록 화면에 더 오래 머물러요. 지금 이 트렌드는 약 ${s}초예요. `
          + "포인터나 키보드 포커스가 올라가 있는 동안에는 캐러셀이 멈춰요.",
      },
      conVotos: (recientes: number, fans: number) => `이번 주 ${votos(recientes)}, 팬 ${cuenta(fans, "명")}`,
      sinVotos: (enTemporada: number) => `이번 주 표 없음 · 이번 시즌 ${votos(enTemporada)}`,
      subio: (nombre: string, desde: number, hasta: number) =>
        `${nombre} ${lugar(desde)}에서 ${lugar(hasta)}로 상승`,
    },

    rankings: {
      titulo: "모든 랭킹",
      /** Los votos vigentes de la temporada en curso y, si se conocen, los de siempre. */
      votos: (enTemporada: number, enTotal?: number) =>
        enTotal === undefined
          ? `이번 시즌 ${votos(enTemporada)}`
          : `이번 시즌 ${votos(enTemporada)}, 누적 ${votos(enTotal)}`,
      dimensiones: (ranking: string) => `${ranking}의 부문`,
      red: "은하 둘러보기",
    },

    pulso: {
      titulo: "투표의 맥박",
      resumen: "점 하나가 지금도 유효한 표 하나예요. 랭킹마다 한 줄, 후보마다 한 가지 색이에요.",
      vacio: "아직 표가 없어요. 첫 표가 여기에 점으로 나타날 거예요.",
    },

    fiesta: {
      titulo: "축제 맛보기",
      texto:
        "확정된 한 표는 이렇게 보이고 이렇게 들려요. 소리는 처음에는 꺼져 있고, 상단의 버튼으로 켤 수 있어요. "
        + "애니메이션을 일시정지하면 파펠 피카도 종이 장식이 떨어지지 않아요.",
      celebrar: "한 표 축하하기",
      celebrarFuerte: "더 큰 한 표 축하하기",
      sonidosDeInterfaz: "인터페이스 소리",
    },

    ejemplo:
      "지금 보이는 건 예시 데이터예요. 사이트가 아직 블록체인을 읽지 않고 있어서, "
      + "여기 보이는 표는 지어낸 거예요.",
  },

  /** Los valores de temporada y espera son provisionales: se dice en la página. */
  paradigma: {
    fuerte: "임시 설정값:",
    /** `espera` llega ya escrita ("7일"). */
    nota: (meses: number, espera: string, diasParaPostular: number) =>
      `시즌은 ${meses}개월, 무료 표를 다시 옮기려면 ${espera} 대기, 시즌이 시작될 때마다 새 후보 라운드가 열리고 `
      + `후보 추천 기간은 ${diasParaPostular}일이에요.`,
    tope: (n: number) => `유료 표는 시즌마다 지갑 하나에 최대 ${n}표예요.`,
    freno: "후보가 시즌 동안 유료 표를 모을수록 유료 표 가격도 올라가요.",
    cierre: "운영해 보면서 조정할 거예요.",
  },

  graficas: {
    cargando: "차트 불러오는 중…",
    verTabla: "데이터를 테이블로 보기",
    /** En la gráfica de posiciones, al pasar por un punto: "3위". */
    lugar: (n: number) => lugar(n),
  },

  ranking: {
    /** De qué está hecho cada voto (lib/composicion.ts): gratis contra pagados, y fans. */
    composicion: {
      gratis: "애정 표 (무료)",
      pagados: "산 밀어주기 (유료)",
      fans: "팬",
      leyenda: "단색: 애정 표, 무료이고 옮길 수 있어요. 줄무늬: 산 밀어주기, 유료이고 고정돼요. 돈을 내는 건 자유지만, 다 보여요.",
      /** `{nombre}` llega como pieza. */
      otro: "애정 표만 보면 {nombre}가 1위예요. 돈으로 막대는 밀 수 있어도 애정은 살 수 없어요.",
      igual: "{nombre}는 애정 표만으로도 1위예요.",
    },
    podio: "시상대",
    subio: (n: number) => `${n}계단 상승`,
    vistas: {
      etiqueta: "랭킹 보기 방식",
      hoy: "오늘",
      hoyNota: "진행 중인 시즌의 유효한 표",
      historico: "역대",
      historicoNota: "시즌마다 남은 결과를 모두 더한 것",
    },
    /** En qué etapa está el ranking. */
    estado: {
      nomination: "후보 추천 중",
      curation: "큐레이션 중",
      voting: "투표 중",
      consolidated: "자리 잡음",
      archived: "보관됨",
    },
    estadoDeTemporada: { current: "진행 중", upcoming: "시작 전", closed: "종료" },
    general: "종합",
    familia: { etiqueta: "이 랭킹의 부문", titulo: "부문별로 보기:" },
    regiones: {
      etiqueta: "지역별 이 랭킹",
      titulo: "지역별로 보기:",
      todas: "모든 지역",
      tuya: "내 지역",
      suma: (n: number) => `${cuenta(n, "개 지역")}의 표를 한 표씩 더해요.`,
      hermano: (region: string) => `${region} 지역이에요. 이 지역의 표는 {todas:모든 지역}에도 더해져요.`,
      votar: {
        titulo: "내 지역에서 투표하기",
        entrada: "여기서는 투표할 수 없어요. 이 랭킹은 각 지역의 표를 더한 거예요. 지갑마다 지역별로 무료 표가 하나씩 있어요.",
        ir: (region: string) => `${region}에서 투표하기`,
        votos: (n: number) => votos(n),
      },
      grafica: {
        parte: (region: string, n: number) => `${region} ${votos(n)}`,
        resumen: (partes: string[]) => `지역별: ${partes.join(", ")}.`,
        total: "합계",
        tabla: "후보별 지역 표",
      },
    },
    migas: { etiqueta: "현재 위치", inicio: "홈" },
    datos: {
      /** `rango` llega ya escrito ("2026년 12월 1일 ~ 2027년 2월 28일"). */
      temporada: (n: number, rango: string) => `시즌 ${n}: ${rango}`,
      votosEnTotal: (n: number) => `누적 ${votos(n)}`,
      votosEnTemporada: (n: number) => `이번 시즌 ${votos(n)}`,
    },
    temporadasNav: { etiqueta: "시즌", titulo: "시즌:" },
    irAVotar: (temporada: number) =>
      `투표는 진행 중인 시즌에서 해요. {ir:시즌 ${temporada}에서 투표하러 가기}.`,
    grafica: {
      tituloHistorico: "역대 랭킹",
      tituloHoy: "오늘의 랭킹",
      posicionesHistorico: "모든 시즌을 합친 역대 순위",
      posicionesDeTemporada: (temporada: number) => `시즌 ${temporada} 순위`,
      columnas: {
        candidato: "후보",
        lugar: "순위",
        votos: "표",
        fans: "팬",
        temporadasConVotos: "표를 받은 시즌",
        gratis: "무료",
        pagados: "유료",
        fecha: "날짜",
      },
    },
    /** Una frase que resume el ranking, para lectores de pantalla. */
    resumen: {
      vacio: "이 랭킹에는 아직 후보가 없어요.",
      sinVotos: (historico: boolean, miembros: number) =>
        `${historico ? "역대 기록에는 아직 표가 없어요." : "이번 시즌에는 아직 아무도 투표하지 않았어요."} `
        + `후보 ${cuenta(miembros, "개")}가 모두 0표로 동점이에요.`,
      puesto: (puesto: number, nombre: string, n: number) => `${lugar(puesto)} ${nombre} ${votos(n)}`,
      conVotos: (historico: boolean, total: number, puestos: string[]) =>
        `${historico ? "역대" : "이번 시즌"} ${votos(total)}. ${puestos.join("; ")}.`,
    },
    historia: {
      titulo: "순위 변화",
      resumen: (temporada: number) =>
        `시즌 ${temporada} 동안 각 후보의 순위예요. 1위가 맨 위에 있어요.`,
      tabla: (temporada: number) => `시즌 ${temporada} 순위 변화`,
      enHoy: "순위 기록은 시즌별로 저장돼요. {hoy:오늘} 보기에서 확인할 수 있어요.",
    },
    dimensiones: {
      titulo: "부문별",
      resumen: (ejes: string[]) =>
        `종합 랭킹과 각 부문(${ejes.join(", ")})에서 후보마다 표를 얼마나 차지하는지 보여 줘요. `
        + "부문마다 투표가 따로 열려요.",
      tabla: "부문별 득표율",
    },
    temporadas: {
      titulo: "시즌",
      resumen:
        "시즌이 끝나면 그 순간의 스냅샷을 해시와 함께 저장해요. 누구나 블록체인을 읽어서 다시 계산해 볼 수 있어요.",
      tabla: "이 랭킹의 시즌",
      columnas: { temporada: "시즌", fechas: "기간", estado: "상태", huella: "스냅샷 해시" },
    },
  },

  /** La página que se comparte después de votar. */
  compartido: {
    tituloDeRespaldo: "투표",
    /** Va encima del nombre, en grande: "내가 투표한 후보" + nombre. */
    votePor: "내가 투표한 후보",
    titulo: (nombre: string) => `내 한 표는 ${nombre}`,
    /** `titulo` es el del ranking, que ya termina con su signo. */
    descripcion: (titulo: string) => `${titulo} 지금 순위를 확인하고 voteRanking에서 같이 투표해요.`,
    vaEn: (_n: number) => "지금 {lugar}위, 이번 시즌 {votos}표예요.",
    ver: "랭킹 보고 투표하기",
    imagen: "공유용 이미지: {descargar:내려받기}.",
    alt: (nombre: string, titulo: string) => `카드: ${titulo} · 내 한 표는 ${nombre}`,
    /** Al pie de la imagen para compartir. */
    pieDeImagen: (puesto: number, n: number) => `${lugar(puesto)} · ${votos(n)}`,
    noExiste: "없는 페이지예요",
  },

  /** Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md). Los nombres de las redes no se traducen. */
  compartir: {
    boton: "공유",
    titulo: "공유하기",
    candidato: (nombre: string) => `${nombre} 공유하기`,
    cerrar: "닫기",
    menu: "다른 방법",
    menuImagen: "이미지와 함께 공유",
    masFormas: "다른 방법으로 공유",
    guardar: "이미지 저장",
    preparando: "이미지를 준비하고 있어요…",
    otraVez: "준비됐어요. 한 번 더 누르면 공유할 수 있어요.",
    copiar: "링크 복사",
    copiado: "링크를 복사했어요.",
    sinCopiar: "링크를 복사하지 못했어요. 주소창에서 복사해 주세요.",
    lista: "SNS와 메신저",
    en: "{red}에 공유",
    nuevaPestana: "새 탭에서 열려요",
    proximamente: "곧 지원 예정",
    proximasNota: "회색으로 표시된 곳은 아직 웹에서 링크를 받지 못해요. 이미지를 저장해서 해당 앱에서 올려 주세요.",
    aviso:
      "각 서비스의 이름과 로고는 해당 권리자의 것이며, 버튼이 어디로 연결되는지 알려 드리기 위해서만 표시해요. "
      + "버튼을 누르기 전에는 voteRanking이 해당 서비스에서 아무것도 불러오지 않아요. 후원, 제휴, 소속 관계는 없어요.",
    /** `titulo` es el del ranking, que ya termina con su signo. */
    textoRanking: (titulo: string) => `${titulo} voteRanking에서 투표해요.`,
    textoCandidato: (nombre: string, titulo: string) => `“${titulo}”에서 ${nombre}에 투표해요.`,
    textoSubio: (nombre: string, puesto: number) => `방금 ${lugar(puesto)}로 올라섰어요: ${nombre}. 한 표 더 어때요?`,
    textoMapa: "여기서는 이런 것들에 투표해요.",
    imagen: {
      alt: (titulo: string) => `랭킹 카드: ${titulo}`,
      podio: "지금의 시상대",
      invitacion: "같이 투표해요",
      sinVotos: "아직 표가 없어요. 첫 표의 주인공이 되어 보세요",
      descripcion: (titulo: string) => `${titulo} 지금의 시상대를 확인하고 voteRanking에서 투표해요.`,
    },
  },
  cadena: {
    verVoto: "원장에서 내 표 보기",
    aviso: "탐색기는 누구나 볼 수 있어요. 내 주소와 그 주소로 서명한 모든 표가 보여요.",
    contar: "집계를 직접 확인하기",
    contarNota: "표 하나하나가 누구에게 주는 표인지 적힌 메모와 함께 이 계정으로 보내는 결제예요.",
  },
  red: {
    titulo: "은하",
    entrada:
      "커뮤니티는 은하, 랭킹은 항성계, 후보는 별이에요. 별은 표를 받을수록 더 밝게 빛나요. "
      + "후보 하나가 여러 항성계에서 동시에 빛날 수도 있어요.",
    mapa: {
      titulo: "별 지도",
      resumen: (nodos: number, rankings: number, relaciones: number) =>
        `지금은 랭킹 ${cuenta(rankings, "개")}, 찾아볼 것 ${cuenta(nodos, "개")}, 관계 ${cuenta(relaciones, "개")}가 있어요. `
        + "아무거나 누르면 그쪽으로 날아가요.",
      gestos: "끌어서 움직이세요. 확대하려면 두 손가락으로 벌리거나, 버튼을 쓰거나, Ctrl을 누른 채 휠을 돌리세요.",
      controles: "지도 움직이기",
      acercar: "확대",
      alejar: "축소",
      centrar: "전체 그림 보기",
      todo: "은하 전체",
      sorpresa: "아무거나 보여 줘",
      buscar: "은하에서 찾기",
      filtros: "지도에 표시할 것",
      activos: "이번 주에 투표가 있었던 것",
      camino: "은하에서 지금 있는 곳",
      viendoTodo: (desde: number, hasta: number, total: number) =>
        `커뮤니티 ${numero(total)}개 중 ${numero(desde)}~${numero(hasta)}번째와 그 주변을 보고 있어요.`,
      viendo: (desde: number, hasta: number, total: number) =>
        `관계 ${cuenta(total, "개")} 중 ${numero(desde)}~${numero(hasta)}번째를 보고 있어요.`,
      nada: "이 조건으로 보여 줄 것이 없어요.",
      anteriores: "이전",
      siguientes: "다음",
      abrirRanking: "이 랭킹 열기",
      verDondeCompite: "어느 랭킹에서 몇 위인지 보기",
      votosRecientes: (n: number) => `최근 7일 동안 ${votos(n)}`,
      enlaces: (n: number) => `관계 ${cuenta(n, "개")}`,
    },
    lista: {
      titulo: "같은 내용을 목록으로",
      resumen: "지도에 보이는 모든 것이에요. 천천히 읽거나 키보드, 스크린 리더로 쓰기 좋아요.",
      porComunidad: "커뮤니티와 랭킹",
      alrededor: (nombre: string) => `“${nombre}” 주변`,
    },
    /**
     * Cada relación, como frase: {a} y {b} son los dos extremos y {r:…} lo que los une.
     * Tras {b} solo van partículas que no cambian con la última letra (에, 의, 에서).
     */
    relaciones: {
      "pertenece-a": "{a}: {b}{r:에 속해요}",
      "subcategoria-de": "{a}: {b}{r:의 하위 카테고리예요}",
      "subdimension-de": "{a}: {b}{r:의 하위 부문이에요}",
      "relacionado-con": "{a}: {b}{r:에 관련돼 있어요}",
      "compite-en": "{a}: {b}{r:에서 겨뤄요}",
      "se-ancla-en": "{a}: {b}{r:에 뿌리를 두고 있어요}",
      mide: "{a}: {b}{r: 기준으로 순위를 매겨요}",
      "dimension-de": "{a}: {b}{r:의 부문이에요}",
      "de-region": "{a}: {b}{r: 지역 랭킹이에요}",
      "de-comunidad": "{a}: {b}{r: 커뮤니티 랭킹이에요}",
    },
    /** Los tipos de nodo, en la leyenda del mapa. */
    tipos: {
      ranking: "랭킹",
      comunidad: "커뮤니티",
      categoria: "카테고리",
      dimension: "부문",
      candidato: "후보",
      region: "지역",
      clase: "분류",
      tipo: "유형",
      otro: "기타",
    },
    /** Los tipos en plural, en los botones que filtran el mapa. */
    plurales: {
      ranking: "랭킹",
      comunidad: "커뮤니티",
      categoria: "카테고리",
      dimension: "부문",
      candidato: "후보",
      region: "지역",
      clase: "분류",
      tipo: "유형",
      otro: "기타",
    },
  },

  buscar: {
    caja: {
      etiqueta: "랭킹, 후보, 커뮤니티 검색",
      ejemplo: "랭킹, 후보, 커뮤니티를 검색해 보세요…",
      ejemploCorto: "랭킹이나 후보…",
      boton: "검색",
      sugerencias: "추천 검색어",
      cuantas: (n: number) => `추천 검색어 ${cuenta(n, "개")}. 위아래 화살표로 고르세요.`,
      sinSugerencias: "추천 검색어가 없어요. Enter를 누르면 검색해요.",
      tambien: (nombre: string) => `다른 이름 “${nombre}”`,
      parecido: "가장 비슷한 결과",
    },
    titulo: "검색",
    entrada:
      "랭킹, 후보, 커뮤니티, 부문을 사이트의 여섯 언어 중 어느 것으로든 찾을 수 있어요. "
      + "초성만 써도 되고, 작은 오타도 괜찮아요.",
    resultados: (n: number, q: string) => `“${q}” 검색 결과 ${cuenta(n, "개")}.`,
    nada: (q: string) => `“${q}”에 맞는 결과가 없어요.`,
    parecidos: (q: string) => `“${q}”와 정확히 일치하는 것이 없어요. 가장 비슷한 결과예요.`,
    verTodos: (n: number) => `${cuenta(n, "개")} 모두 보기`,
    volverATodo: "모든 결과로 돌아가기",
    verEnElMapa: "지도에서 보기",
    prueba: "다른 단어로 검색하거나 {rankings:모든 랭킹}과 {red:은하}를 둘러보세요.",
    rankings: "랭킹",
    dimension: (nombre: string) => `${nombre} 부문`,
    region: (nombre: string) => `${nombre} 지역`,
    todasLasRegiones: "모든 지역",
    candidatos: "후보",
    /** En qué lugar va un candidato en un ranking; {ranking} es el enlace al ranking. */
    conLugar: (puesto: number) => `{ranking} ${lugar(puesto)}`,
    sinLugar: "{ranking}에서 경쟁 중",
    votosHoy: (n: number) => `이번 시즌 ${votos(n)}`,
    sinRanking: "아직 어느 랭킹에도 참가하지 않았어요",
    enLaRed: "은하에서",
    verEnLaRed: "은하 둘러보기",
  },

  /** Votar: la mesa de candidatos y la hoja que sube al tocar "투표하기". */
  voto: {
    mesa: {
      titulo: "투표",
      sinTemporada: "지금은 열려 있는 시즌이 없어서 당분간 투표할 수 없어요.",
      sinWallet:
        "시즌 첫 표는 무료이고 옮길 수도 있어요. 둘러보는 데는 지갑이 필요 없어요. "
        + "투표하기를 누를 때만 지갑을 물어봐요. {guia:테스트용 지갑 만드는 방법}.",
      sinVotar: "이번 시즌에는 아직 투표하지 않았어요. 첫 표는 무료예요.",
      /** `{nombre}` es el candidato que tiene el voto gratis. */
      gratisCon: (yaSePuedeMover: boolean, espera: string) => (yaSePuedeMover
        ? "무료 표를 준 후보: {nombre}. 이제 옮길 수 있어요."
        : `무료 표를 준 후보: {nombre}. 옮길 수 있을 때까지 ${espera} 남았어요.`),
      pagados: (quedan: number, tope: number, costo: string) => (quedan > 0
        ? `유료 표가 ${tope}표 중 ${quedan}표 남았어요. 다음 표 비용: ${costo}부터.`
        : `이번 시즌 유료 표 ${tope}표를 모두 썼어요.`),
      practicaFuerte: "연습 모드.",
      practica:
        "아직 Xaman과 연결되지 않았어요. 이 표들은 이 브라우저에만 저장되고 블록체인에는 올라가지 않아요. "
        + "투표가 어떤 느낌인지 미리 체험해 볼 수 있어요.",
      borrar: "내 연습 표 지우기",
      tuVotoGratis: "내 무료 표",
      votosTuyos: (n: number) => `내 표 ${votos(n)}`,
      votarPor: (nombre: string) => `${nombre}에 투표하기`,
      votar: "투표하기",
      reglas: (espera: string, tope: number, precios: string[]) =>
        `무료 표: 시즌마다 지갑 하나에 1표이고, ${espera}마다 옮길 수 있어요. `
        + `유료 표: 시즌마다 최대 ${tope}표이고, 살 때마다 이전보다 비싸지며(${precios.join(", ")}…) `
        + "한번 주면 옮길 수 없어요. 모두 임시 설정값이에요.",
      /** El freno por candidato (cost.py), cuando la temporada lo tiene. */
      freno:
        "후보가 이번 시즌에 받은 유료 표가 (누구에게서든) 많을수록 다음 표가 비싸져요. "
        + "여러 지갑으로 나눠도 싸지지 않아요.",
    },
    hoja: {
      pasos: { etiqueta: "투표 단계", elegir: "선택", firmar: "서명", confirmar: "확정", listo: "완료: " },
      cerrar: "닫기",
      titulo: {
        confirmado: "투표 확정!",
        rechazado: "이 결제는 표로 인정되지 않았어요",
        votarPor: (nombre: string) => `${nombre}에 투표하기`,
      },
      firma: {
        practica: "연습용 지갑으로 서명하는 중…",
        preparando: "서명 요청을 준비하는 중…",
        enviada: "휴대폰의 Xaman으로 서명 요청을 보냈어요. 여기서 바로 열 수도 있어요.",
        abre: "Xaman을 열어 투표 내용을 확인하고 서명해 주세요.",
        abrir: "Xaman 열고 서명하기",
        qrAlt: "서명 요청 QR 코드",
        qrPie: "컴퓨터에서는 Xaman으로 스캔하세요.",
        esperando: "서명을 기다리는 중",
      },
      firmado: {
        linea: "서명 완료! 표가 가는 중이에요.",
        practica: "연습 모드로 확정하는 중",
        cadena: "블록체인의 확정을 기다리는 중",
      },
      hecho: {
        sello: "투표 확정",
        movido: (de: string, a: string) => `무료 표를 옮겼어요: ${de} → ${a}`,
        pagado: (nombre: string) => `유료 표 1표가 ${nombre}에 더해졌어요. 이 표는 시즌 내내 옮길 수 없어요.`,
        gratis: (nombre: string, espera: string) =>
          `무료 표를 ${nombre}에 줬어요. ${espera} 뒤에 옮길 수 있어요.`,
        /** `{nombre}`, `{lugar}` (el número del lugar) y `{votos}` (el número de votos) llegan como piezas. */
        posicion: (_votos: number) => "{nombre}: 지금 {lugar}위, {votos}표예요.",
        practica: "연습 표였어요. 이 브라우저에만 저장됐어요.",
      },
      tarde: "서명은 끝났지만 아직 집계에 반영되지 않았어요. 잠시 후 랭킹에서 볼 수 있어요.",
      errores: {
        sinCuenta: "프로젝트 계정이 아직 설정되지 않아서, 지금은 블록체인으로 투표할 수 없어요.",
        cancelada: "서명을 취소했어요. 표는 전송되지 않았어요.",
        firma: "투표에 서명하지 못했어요.",
      },
      conectar: {
        gratis: "시즌 첫 표는 무료예요.",
        practica: "아직 Xaman과 연결되지 않아서 연습용 지갑으로 투표해요. 블록체인에는 아무것도 올라가지 않아요.",
        xaman: "투표하려면 Testnet에서 Xaman 지갑을 연결하세요.",
        conectando: "연결 중…",
        usarPractica: "연습용 지갑 쓰기",
        conectarXaman: "Xaman 연결하기",
        guia: "지갑이 없나요? 테스트용 지갑은 이렇게 만들어요",
      },
      opciones: {
        sinLector: "블록체인에서 내 표를 읽지 못해서, 표시된 비용이 정확하지 않을 수 있어요.",
        gratis: (nombre: string) => `${nombre}에 내 무료 표 주기`,
        gratisNota: (espera: string) => `무료예요. ${espera} 뒤에 옮길 수 있어요.`,
        mover: "내 무료 표를 여기로 옮기기",
        moverNota: (de: string) => `지금은 ${de}에 있어요. 옮기는 건 무료예요.`,
        moverEspera: (de: string, espera: string) =>
          `무료 표는 지금 ${de}에 있어요. 여기로 옮길 수 있을 때까지 ${espera} 남았어요.`,
        pagado: (costo: string) => `유료 표 1표 더하기 (${costo})`,
        pagadoNota: (numero: number, tope: number, nombre: string) =>
          `이번 시즌 유료 표 ${tope}표 중 ${numero}번째 표이고, ${nombre}에 고정돼요. `
          + "살 때마다 이전보다 비싸져요. Testnet에서는 가치가 없는 테스트용 XRP로 내요.",
        pagadoTope: (tope: number) => `이번 시즌 유료 표 ${tope}표를 모두 썼어요.`,
      },
      acciones: {
        compartir: "공유하기",
        otraVez: "한 번 더 투표하기",
        volver: "돌아가기",
      },
      /** El texto que se comparte después de votar. */
      compartir: (nombre: string) => `내 선택은 ${nombre}! 함께할 사람?`,
      sigue: "이 창은 닫아도 돼요. 표는 계속 처리되고 있어요.",
    },
    /** Por qué un pago no contó como voto. */
    rechazos: {
      unknown_ranking: "목록에 없는 랭킹이에요.",
      no_season: "지금은 열려 있는 시즌이 없어요.",
      unknown_candidate: "이 랭킹에서 겨루는 후보가 아니에요.",
      not_yet_member: "그 후보는 그때 아직 랭킹에 들어오지 않았어요.",
      retired_candidate: "그 후보는 이미 랭킹에서 빠졌어요.",
      underpaid: "결제 금액이 그 표의 비용에 못 미쳤어요.",
      same_candidate: "무료 표가 이미 그 후보에게 있었어요.",
      cooldown: "무료 표를 옮기기 위한 대기 시간이 아직 지나지 않았어요.",
      paid_cap: "이번 시즌 유료 표를 이미 모두 썼어요.",
      archived_ranking: "그 랭킹은 보관되어 더 이상 표를 받지 않아요.",
      grouping_ranking: "그 랭킹은 각 지역의 표를 더하는 랭킹이에요. 투표는 지역별 랭킹에서 해요.",
      payment_failed: "결제가 네트워크에서 실패해서 표로 세지 않았어요.",
      sanctioned_wallet: "이 지갑은 여러 사람인 척해서 퇴출되었기 때문에 표가 세지지 않아요.",
      otro: "투표 규칙에 맞지 않아서 이 결제는 표로 세지 않았어요.",
    },
    gratis: "무료",
  },

  /** La wallet en la cabecera y lo que puede fallar al usarla. */
  wallet: {
    xaman: {
      obtener: "Xaman 받기",
      cuenta: "계정 만드는 방법",
      nota: "두 페이지 모두 Xaman 공식 페이지이고 영어로 되어 있어요. XRP를 살 필요는 없어요. Testnet의 테스트 XRP는 무료예요.",
    },
    conectando: "연결 중…",
    practica: "연습용 지갑",
    conectar: "지갑 연결하기",
    /** Por código (lib/wallets/types.ts). `{red}` es el nombre de la cadena. */
    errores: {
      conectar: "지갑을 연결하지 못했어요",
      sin_clave: "사이트 설정에 Xaman 키가 없어요",
      no_es_prueba: "테스트 네트워크가 아니에요: {red}",
      no_lista: "Xaman이 아직 서명할 준비가 안 됐어요",
      sin_solicitud: "Xaman이 서명 요청을 만들지 못했어요",
      sin_cuenta: "지갑을 읽지 못했어요",
      sin_firma: "Xaman에서 서명이 돌아오지 않았어요",
      cancelada: "서명하지 않아서 아무것도 연결되지 않았어요. 언제든 다시 시도할 수 있어요.",
      otra_ventana: "다른 브라우저에서 시작했거나 시간이 지난 서명이에요. 여기서 다시 연결해 주세요.",
    },
  },

  /** La cuenta del fan en la cabecera: estado, apodo, dirección y edad (docs/CUENTA.md).
   * La pregunta de la edad es neutral: ningún texto dice qué respuesta deja pasar. */
  cuenta: {
    abrir: "내 계정",
    cerrar: "닫기",
    estado: { dentro: "연결됨", practica: "연습", vencida: "다시 서명하기" },
    vencida: "Xaman은 서명을 24시간 동안 기억해요. 투표하려면 한 번 더 서명해 주세요. 그동안에도 읽고 쓸 수 있어요.",
    salir: "로그아웃",
    salirNota: "로그아웃하면 이 브라우저에서 세션이 끝나고 지갑 연결도 끊겨요. 표는 그대로 남아요.",
    direccion: {
      titulo: "내 지갑 주소",
      copiar: "주소 복사",
      copiada: "복사했어요",
      sinCopiar: "복사하지 못했어요. 선택해서 직접 복사해 주세요.",
      publica: "여기서는 이 주소 대신 닉네임을 보여 줘요. 편의를 위한 것이지 익명은 아니에요. 내 표는 XRP Ledger에 공개돼 있어요.",
    },
    apodo: {
      campo: "닉네임",
      guardar: "저장",
      reglas: "3~24자: 글자, 숫자, 띄어쓰기, 하이픈. 하루에 한 번 바꿀 수 있어요.",
      borrar: "내 닉네임 삭제",
      otro: "다른 이름 받기",
      guardado: "저장했어요.",
      borrado: (n: string) => `됐어요. 새 이름: ${n}.`,
      fallo: "닉네임을 바꾸지 못했어요",
      /** Lo usa la moderación. */
      equipo: { titulo: "닉네임 초기화", boton: "초기화하기", listo: (n: string) => `됐어요. 새 닉네임: ${n}.` },
    },
    /** El voto oculto (docs/VOTO_OCULTO.md). Nunca se le llama "secreto". */
    oculto: {
      titulo: "voteRanking에서 숨김",
      que: "표는 똑같이 반영되지만, 이 사이트는 내 표라고 알려 주지 않아요. 이미 던진 표도 포함돼요.",
      enXrpl: "비밀 투표는 아니에요. 지갑 주소를 아는 사람은 XRP Ledger에서 여전히 볼 수 있어요.",
      prendido: "켰어요. 이제 사이트는 어떤 표가 내 것인지 알려 주지 않아요.",
      apagado: "껐어요. 사이트가 어떤 표가 내 것인지 다시 알려 줄 수 있어요.",
      fallo: "바꾸지 못했어요",
      aqui: "사이트는 이 표가 내 것이라고 알려 주지 않아요.",
      entra: "내 표는 여기서 숨겨져 있어요. 표를 보고 투표하려면 다시 로그인해 주세요.",
    },
    /** Hasta tres temas, privados (docs/CUENTA.md). */
    gustos: {
      titulo: "좋아하는 주제",
      pregunta: "어떤 주제를 가장 좋아하세요?",
      que: (n: number) => `${n}개까지 고를 수 있어요. 내 홈에서 먼저 나오고, 나만 볼 수 있어요.`,
      van: (n: number, tope: number) => `저장했어요: ${tope}개 중 ${n}개.`,
      lleno: (n: number) => `벌써 ${n}개예요. 다른 주제를 고르려면 하나를 빼 주세요.`,
      borrados: "삭제했어요. 이제 주제를 저장하지 않아요.",
      borrar: "내 주제 삭제",
      listo: "완료",
      saltar: "건너뛰기",
      primero: "내 주제가 먼저 나와요. 계정에서 바꿀 수 있어요.",
      idioma: "지금 쓰는 언어도 계정에 저장돼요. 둘 다 계정에서 바꾸거나 삭제할 수 있어요.",
      fallo: "주제를 저장하지 못했어요",
    },
    /** El idioma que recuerda la cuenta. */
    idioma: {
      titulo: "언어",
      sin: "계정에 저장된 언어가 없어요.",
      que: "다른 기기에서 로그인하면 사이트가 이 언어로 열려요. 다른 사람도 닉네임과 함께 볼 수 있어요.",
      guardar: (nombre: string) => `${nombre} 저장`,
      borrar: "내 언어 삭제",
      fallo: "언어를 바꾸지 못했어요",
    },
    /** Borrar la cuenta: qué se va y qué se queda. */
    borrar: {
      boton: "계정 삭제",
      titulo: "계정을 삭제할까요?",
      seVa: "닉네임, 아바타, 주제, 언어, 반응이 삭제되고 모든 기기에서 로그아웃돼요.",
      votos: "표는 남아요. XRP Ledger에 기록돼 있어서 아무도 지울 수 없어요. 여기서 숨겨 두었다면 더 이상 숨겨지지 않아요.",
      mensajes: "글과 댓글은 닉네임 없이 줄인 지갑 주소와 함께 남아요. 남기고 싶지 않다면 계정을 삭제하기 전에 내려 주세요.",
      edad: "나이대는 답한 지 30일이 될 때까지 보관하고, 그다음 삭제해요.",
      confirmar: "계정 삭제",
      cancelar: "계정 유지",
      fallo: "계정을 삭제하지 못했어요",
    },
    edad: {
      titulo: "계정을 마무리할 질문 하나",
      campo: "나이가 몇 살인가요?",
      nota: "연령대만 저장하고 정확한 나이는 저장하지 않아요.",
      seguir: "계속",
      ahoraNo: "나중에 할게요, 로그아웃",
      numero: "나이를 숫자로 적어 주세요.",
      fallo: "답변을 저장하지 못했어요",
      sinCuenta: { titulo: "답해 주셔서 고마워요", texto: "지금은 계정을 만들어 드릴 수 없어요. 사이트는 계속 자유롭게 둘러볼 수 있어요.", seguir: "계속 둘러보기" },
      sinPagos: "이 계정에서는 유료 표를 쓸 수 없어요. 무료 표는 똑같이 반영돼요.",
      sinApoyos: "이 계정에서는 후원 결제를 쓸 수 없어요. 도와주려는 마음 고마워요!",
    },
    errores: {
      salir: "오프라인이라 이 브라우저에는 아직 로그인돼 있어요. 연결되면 다시 시도해 주세요.",
      pausa: "지금은 이 브라우저에서 계정을 만들 수 없어요. 계속 둘러볼 수 있어요.",
    },
  },

  /** El foro: hilos (스레드), mensajes (메시지), reportes (신고). */
  foro: {
    titulo: "심사위원실",
    tituloHilo: "심사위원실 스레드",
    entrada:
      "여기서는 여러분이 심사위원이에요. 후보와 새 랭킹을 제안하고, 함께 토론하고, 좋아하는 후보를 응원하세요. "
      + "읽기는 누구나 할 수 있고, 글을 쓰려면 지갑으로 로그인하세요.",
    moderacion: "{enlace:모더레이션과 공개 기록}: 무엇을 숨겼는지, 누가 왜 결정했는지 볼 수 있어요.",
    filtros: {
      etiqueta: "스레드 종류",
      todo: "전체",
      discussion: "대화",
      nomination: "후보 추천",
      ranking_proposal: "랭킹 제안",
    },
    tipos: { discussion: "대화", nomination: "후보 추천", ranking_proposal: "랭킹 제안", comments: "댓글" },
    roles: { fan: "팬", moderator: "모더레이터", admin: "관리자" },
    /** Motivos para reportar algo. */
    motivos: {
      spam: "스팸이나 광고예요",
      abuse: "누군가를 공격하거나 괴롭혀요",
      off_topic: "주제와 상관없어요",
      illegal: "불법일 수 있어요",
      rights: "권리자의 허락 없이 사용했어요",
      other: "다른 이유",
    },
    cargandoHilos: "스레드 불러오는 중…",
    vacio: "여기에는 아직 스레드가 없어요.",
    vacioDentro: "위 버튼으로 첫 스레드를 열어 보세요.",
    vacioFuera: "지갑으로 로그인해서 첫 스레드를 열어 보세요.",
    fila: {
      en: (ranking: string) => `랭킹: ${ranking}`,
      mensajes: (n: number) => `메시지 ${cuenta(n, "개")}`,
      ultimo: (hace: string) => `마지막 메시지 ${hace}`,
      cerrado: "답글 잠김",
      oculto: "모더레이션으로 숨김",
    },
    nuevo: {
      titulo: "스레드 열기",
      que: "무엇을 열까요?",
      conversacion: "대화",
      propuesta: "새 랭킹 제안",
      campoTitulo: "제목",
      ejemplo: "가장 무시무시한 드래곤은?",
      campoMensaje: "메시지",
      nota: "무엇을 두고 투표할지, 어떤 후보가 들어갈지 알려 주세요. 지금은 운영팀이 이런 제안을 바탕으로 랭킹을 만들어요.",
      publicado: "스레드를 올렸어요. {ver:스레드 보기}",
      publicando: "올리는 중…",
      publicar: "스레드 올리기",
    },
    puerta: {
      cerrado: "심사위원실은 서버가 켜지면 열려요. 그동안 랭킹을 둘러보세요.",
      /** `{direccion}` es la wallet, abreviada. Siempre termina en "지갑으로", que no cambia. */
      dentro: (rol: string, practica: boolean) =>
        `{direccion}${rol === "admin" ? " (관리자)" : rol === "moderator" ? " (모더레이터)" : ""}`
        + `${practica ? " 연습용 지갑으로" : " 지갑으로"} 로그인했어요.`,
      salir: "로그아웃",
      entrando: "로그인 중…",
      entrar: "지갑으로 로그인",
      para: {
        escribir: "글을 쓰려면 로그인하세요. 읽기만 할 때는 필요 없어요.",
        responder: "답글을 달려면 로그인하세요. 읽기만 할 때는 필요 없어요.",
        postular: "후보를 추천하거나 응원하려면 로그인하세요. 읽기만 할 때는 필요 없어요.",
        equipo: "운영팀이라면 로그인하세요. 읽기만 할 때는 필요 없어요.",
        bandeja: "메시지를 읽으려면 관리자 지갑으로 로그인하세요.",
        comentar: "댓글을 달려면 로그인하세요. 읽기만 할 때는 필요 없어요.",
      },
    },
    firma: {
      fuerte: "심사위원실에 로그인하려면 Xaman에서 서명하세요.",
      texto: "서명은 무료이고 블록체인으로 전송되지 않아요.",
      aviso: "휴대폰으로 알림을 보냈어요.",
      abrelo: "버튼으로 열거나 코드를 스캔하세요.",
      abrir: "Xaman 열기",
      qrAlt: "심사위원실 로그인 서명용 QR 코드",
      sinFirma: "서명하지 않아서 로그인되지 않았어요. 언제든 다시 시도할 수 있어요.",
    },
    /** Lo que puede fallar, por código: los avisos del navegador y, además,
     * una frase para cada código del servidor del foro (FORUM_CODES). */
    /** Sanciones y escalera de alcance (docs/SANCIONES.md): lo que ve la propia wallet y su marca pública. */
    estado: {
      /** `motivo` es lo que escribió el equipo al advertir. */
      advertida: (motivo: string) =>
        `팀의 경고: ${motivo}. 규칙상 여러 사람인 척하는 것(지갑 농장, 봇, 가짜 계정)은 금지돼요. `
        + "경고는 한 번뿐이에요. 다음에는 이 지갑들이 퇴출됩니다.",
      expulsada: "이 지갑은 여러 사람인 척해서 퇴출되었어요. 표는 세지지 않고 심사위원실에도 글을 쓸 수 없어요.",
      revision: "위반이 두 번 확인되어, 내가 쓴 글은 다른 사람에게 보이기 전에 팀의 승인을 기다려요.",
      fuera: "위반이 세 번 확인되어 이 지갑은 더 이상 심사위원실에 글을 쓸 수 없어요.",
      plegado: "규칙 위반으로 팀이 접어 두었어요.",
      mostrar: "그래도 보기",
      pendiente: "팀의 승인을 기다리는 중이에요. 나와 팀만 볼 수 있어요.",
      retirado: "팀이 삭제했어요.",
      sancionada: "제재됨",
      sancionadaTitulo: "여러 사람인 척해서 퇴출됨",
    },
    errores: {
      error: "심사위원실에서 문제가 생겼어요.",
      offline: "연결이 끊겼어요. 인터넷을 확인하고 다시 시도해 주세요.",
      bad_data: "입력 내용을 확인해 주세요. 형식이 맞지 않는 항목이 있어요.",
      no_sign: "이 지갑은 아직 심사위원실 로그인용 서명을 할 수 없어요.",
      practice_disabled: "심사위원실은 연습용 지갑을 받지 않아요. 글을 쓰려면 Xaman이 필요한데, 사이트에서는 아직 준비 중이에요. 읽기는 누구나 할 수 있어요.",
      grouping_ranking: "이 랭킹은 각 지역의 표를 더하는 랭킹이에요. 라운드는 지역별 랭킹에서 열어요.",
      translation_off: "지금은 번역을 쓸 수 없어요.",
      translation_limit: "오늘은 번역을 많이 요청했어요. 내일 다시 시도해 주세요.",
      translation_month: "이번 달 번역을 모두 썼어요. 다음 달에 다시 시도해 주세요.",
      translation_failed: "지금은 번역하지 못했어요. 잠시 후 다시 시도해 주세요.",
      archived: "이 랭킹은 이미 작별했어요. 더 이상 댓글을 받지 않아요.",
      comments_hidden: "팀이 검토하는 동안 이 랭킹의 댓글을 숨겼어요.",
      banned: "이 지갑은 여러 사람인 척해서 퇴출되었어요. 실수라고 생각하면 문의 양식으로 알려 주세요.",
      forum_banned: "위반이 세 번 확인되어 이 지갑은 더 이상 심사위원실에 글을 쓸 수 없어요.",
      under_review: "새 글은 팀의 승인을 기다리기 때문에 지금은 스레드나 후보 추천을 시작할 수 없어요.",
      single_off: "서명 한 번으로 로그인하는 기능은 아직 서버에서 준비 중이에요.",
      bad_receipt: "Xaman에서 서명을 확인하지 못했어요. 다시 시도해 주세요.",
      old_receipt: "이전 방문 때의 서명이에요. 다시 로그인해 주세요.",
      receipt_unavailable: "지금은 Xaman에서 서명을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.",
      wrong_network: "지갑이 다른 네트워크에 있어요. Xaman에서 XRPL Testnet으로 바꾸고 다시 연결해 주세요.",
      wrong_wallet: "다른 지갑으로 로그인돼 있어요. 로그아웃하고 이 지갑을 연결해 주세요.",
      bad_age: "나이를 숫자로 적어 주세요.",
      age_set: "이미 답한 질문이에요. 답한 지 30일이 지나면 바꿀 수 있어요.",
      age_required: "먼저 계정을 마무리해 주세요. 나이가 빠져 있어요.",
      pay_age: "이 계정에서는 결제를 쓸 수 없어요. 무료 표는 똑같이 반영돼요.",
      too_many_tastes: "주제는 세 개까지 고를 수 있어요.",
      bad_taste: "그 주제는 이제 카탈로그에 없어요. 페이지를 새로고침하고 다시 골라 주세요.",
      nickname_length: "닉네임은 3~24자예요.",
      nickname_letters: "글자, 숫자, 띄어쓰기, 하이픈을 쓰고 글자를 하나 이상 넣어 주세요.",
      nickname_taken: "이미 있는 닉네임이거나 똑같이 읽히는 닉네임이에요. 다른 이름을 써 보세요.",
      nickname_reserved: "팀이나 유명인으로 오해받을 수 있는 닉네임이에요. 다른 이름을 써 보세요.",
      nickname_soon: "닉네임은 하루에 한 번 바꿀 수 있어요. 삭제는 언제든 할 수 있어요.",
      bad_reply: "이 글에는 더 이상 답글을 달 수 없어요.",
      bad_favorite: "그 후보는 이제 이 랭킹에 없어요.",
      own_post: "반응은 다른 사람이 쓴 글에만 남길 수 있어요.",
      bad_reaction: "없는 반응이에요.",
      bad_text: "번역은 1자에서 4000자 사이여야 해요.",
      same_lang: "그 글은 이미 그 언어로 쓰여 있어요.",
      bad_status: "그런 상태는 없어요.",
      bad_lang: "그 언어는 이 사이트에 없어요.",
      entrar: "심사위원실에 로그인하지 못했어요.",
      // Los códigos del servidor del foro.
      bad_challenge: "인증 요청이 만료됐거나 이미 사용됐어요. 다시 시도해 주세요.",
      bad_signature: "이 지갑에 맞는 서명이 아니에요.",
      login_required: "이 작업을 하려면 지갑으로 로그인하세요.",
      master_disabled: "이 계정은 마스터 키가 꺼져 있어요. 지금 쓰는 키로 서명해 주세요.",
      no_account: "이 계정은 아직 네트워크에 없어요. 테스트용 XRP로 활성화해 주세요.",
      forbidden: "이 작업을 할 권한이 없어요.",
      muted: "이 지갑은 지금 심사위원실에서 일시 정지된 상태예요.",
      signature_required: "관리자는 항상 지갑으로 서명해서 로그인해요.",
      not_found: "더 이상 없거나 찾을 수 없어요.",
      already_member: "그 후보는 이미 이 랭킹에서 겨루고 있어요.",
      bad_community: "그 짧은 이름은 네트워크에서 이미 커뮤니티가 아닌 다른 것으로 쓰이고 있어요.",
      bad_slug: "짧은 이름은 영문 소문자, 숫자, 하이픈으로 정해 주세요.",
      closed: "이미 마감돼서 응원이나 변경을 더 받지 않아요.",
      curating: "이 라운드의 큐레이션이 아직 끝나지 않았어요.",
      decided: "이 후보 추천은 이미 결정됐어요.",
      duplicate: "이번 라운드에 누군가 이미 그 이름을 추천했어요.",
      exists: "이미 있는 랭킹이에요.",
      is_admin: "그 지갑은 서버 설정에서 관리자로 지정돼 있어요.",
      admin_only: "모더레이터의 일시 정지와 해제는 관리자만 할 수 있어요.",
      locked: "이 스레드는 답글이 잠겨 있어요.",
      no_round: "열려 있는 라운드가 없어요.",
      not_closed: "그 라운드는 아직 최종 명단이 없어요.",
      not_nominating: "이 랭킹은 지금 후보 추천을 받지 않아요.",
      not_open: "라운드가 아직 열리지 않았어요.",
      own_content: "내가 쓴 글은 신고할 수 없어요.",
      pending: "아직 결정하지 않은 후보 추천이 남아 있어요.",
      round_open: "이 랭킹에는 이미 열려 있는 라운드가 있어요.",
      too_few: "승인된 후보가 너무 적어서 명단을 확정할 수 없어요.",
      bad_action: "여기에는 쓸 수 없는 작업이에요.",
      bad_address: "XRPL 주소가 아닌 것 같아요.",
      bad_anchor: "그 트랜잭션은 이 명단의 해시와 맞지 않아요.",
      bad_decision: "결정은 승인, 합치기, 반려 중 하나예요.",
      bad_kind: "없는 스레드 종류예요.",
      bad_length: "글이 너무 짧거나 너무 길어요.",
      bad_merge: "같은 라운드에서 아직 유효한 다른 후보 추천을 골라 주세요.",
      bad_reason: "목록에서 사유를 골라 주세요.",
      bad_role: "모더레이터로 지정하거나 팬으로 되돌리는 것만 할 수 있어요.",
      bad_target: "메시지나 스레드만 관리하거나 신고할 수 있어요.",
      bad_tx: "XRPL 트랜잭션 ID가 아닌 것 같아요.",
      busy: "지금 로그인 시도가 너무 많아요. 몇 분 뒤에 다시 시도해 주세요.",
      rate_limited: "오늘 한도를 다 썼어요. 내일 다시 와 주세요.",
      chain_unavailable: "XRPL에서 내 계정을 조회하지 못했어요. 잠시 후 다시 시도해 주세요.",
      no_chain: "지금은 이 서버가 블록체인을 읽을 수 없어요.",
      no_server: "심사위원실은 서버가 켜지면 열려요. 그동안 랭킹을 둘러보세요.",
      bad_origin: "이 작업은 voteRanking에서만 할 수 있어요.",
      bridge_only: "심사위원실 서버가 요청을 받지 않았어요. 몇 분 뒤에 다시 시도해 주세요.",
      too_big: "보내기에는 너무 커요.",
      bad_server: "심사위원실 서버가 알 수 없는 응답을 보냈어요.",
    } as Record<string, string>,
    lista: {
      herramientas: "정렬과 필터",
      orden: "정렬",
      ordenes: { active: "최근 활동순", new: "최신순", replies: "글 많은 순", support: "공감 많은 순" },
      tema: "주제",
      todos: "모든 주제",
      personas: (n: number) => cuenta(n, "명"),
      hoy: (n: number) => `오늘 ${cuenta(n, "개")}`,
      apoyo: (n: number) => `${cuenta(n, "명")} 공감`,
      nuevos: (n: number) => `새 글 ${cuenta(n, "개")}`,
      abrir: "스레드 열기",
      cerrar: "양식 닫기",
      mas: "스레드 더 보기",
      cargando: "스레드를 더 불러오는 중…",
      nadaAqui: "이 조건에 맞는 스레드가 없어요.",
    },
    conversacion: {
      herramientas: "스레드 둘러보기",
      mensajes: (n: number) => `글 ${cuenta(n, "개")}`,
      orden: "순서",
      ordenes: { viejas: "처음부터", nuevas: "최신순", respondidas: "답글 많은 순", apoyadas: "공감 많은 순" },
      ver: (n: number) => `답글 ${cuenta(n, "개")} 보기`,
      plegar: (n: number) => `답글 ${cuenta(n, "개")} 접기`,
      verMas: (n: number) => `답글 ${cuenta(n, "개")} 더 보기`,
      plegarTodo: "모두 접기",
      desplegarTodo: "모두 펼치기",
      responder: "답글",
      responderA: (quien: string) => `${quien}에게 답글 달기`,
      responderAlHilo: "스레드에 답글 달기",
      contestaA: "{quien}에게 답글",
      autor: "스레드를 연 팬",
      tu: "나",
      nuevo: "새 글",
      irANuevo: (n: number) => `새 글로 이동 (${cuenta(n, "개")})`,
      siguienteNuevo: (i: number, n: number) => `다음 새 글 (${numero(n)}개 중 ${numero(i)}번째)`,
      publicada: "답글을 올렸어요.",
      cancelar: "취소",
    },
    reacciones: {
      etiqueta: "반응",
      poner: "반응하기",
      tipos: { applause: "박수", good_point: "좋은 지적", convinced: "설득됐어요", fun: "재미있어요" },
      cuantas: (que: string, n: number) => `${que}: ${cuenta(n, "명")}`,
    },
    favorito: {
      campo: "내 최애",
      ninguno: "최애 없음",
      nota: "글에 그 후보의 색이 표시돼요. 직접 고를 때만 표시되고, 투표 내용에서 가져오지 않아요.",
      defiende: "{quien} 응원 중",
      bandos: "여기서 응원받는 후보",
      bando: (quien: string, n: number) => `${quien}: ${cuenta(n, "명")}`,
    },
    hilo: {
      noDisponible: "볼 수 없는 스레드예요",
      volver: "심사위원실로 돌아가기",
      cargando: "스레드 불러오는 중…",
      migas: "현재 위치",
      postulacion: (estado: string) => `후보 추천: ${estado}`,
      cerrado: "답글 잠김",
      oculto: (motivo: string) => `모더레이션으로 숨김${motivo ? `: ${motivo}` : ""}`,
      notaOculto: "이 스레드는 숨겨져 있어요. 답글을 달려면 먼저 다시 표시해야 해요.",
      notaCerrado: "이 스레드는 답글이 잠겨 있어요.",
      /** `hace` llega ya escrito: "5분 전", "어제", "2027년 1월 3일". */
      abrio: (hace: string) => `${hace} 스레드를 열었어요`,
      respondio: (hace: string) => `${hace} 답글을 달았어요`,
      retirado: "작성자가 이 메시지를 내렸어요.",
      /** El botón para leer un mensaje en el idioma de la página (docs/TRADUCCION.md). */
      traduccion: {
        traducir: "번역하기",
        verOriginal: "원문 보기",
        traduciendo: "번역 중…",
        automatica: "자동 번역",
        escritoEn: "원문 언어:",
      },
      ocultoRevision: "검토하는 동안 모더레이션으로 숨긴 메시지예요.",
      ocultoMod: (motivo: string) => `숨김${motivo ? `: ${motivo}` : ""}. 모더레이터에게만 보여요.`,
      confirmarRetiro: "내 메시지를 내릴까요? 내용은 영구적으로 지워져요.",
      retirar: "내 메시지 내리기",
      reportar: "신고하기",
      sinRevisar: (n: number) => `검토를 기다리는 신고 ${cuenta(n, "건")}`,
      reporte: {
        elige: "사유를 골라 주세요.",
        ya: "이미 신고했어요.",
        ocultado: "고마워요. 이 신고로 모더레이터가 검토할 때까지 숨겨졌어요.",
        gracias: "고마워요. 모더레이터가 검토할 거예요.",
        porQue: "왜 신고하나요?",
        porQueHilo: "이 스레드를 왜 신고하나요? 스레드 전체가 신고돼요.",
        nota: "모더레이터에게 더 알릴 내용 (선택)",
        privado: "신고는 공개되지 않아요. 모더레이션 기록에는 누가 신고했는지 절대 남지 않아요.",
        mandar: "신고 보내기",
        cancelar: "취소",
      },
      mod: {
        ocultar: "숨기기",
        dejarVisible: "다시 표시하기",
        seQueda: "검토 완료: 그대로 두기",
        cerrar: "답글 잠그기",
        reabrir: "답글 다시 열기",
        elHilo: "스레드",
        elMensaje: "메시지",
        motivo: "사유 (기록에 공개돼요)",
        cancelar: "취소",
        falta: "위반 확인",
        retirar: "바로 삭제",
        aprobar: "승인",
        categoria: "삭제 이유",
        categorias: { threat: "협박", personal_data: "개인 정보", child_abuse: "아동 학대", other_illegal: "기타 불법 콘텐츠" },
        /** Lo que pasó con el autor tras la falta. */
        escalon: { folded: "위반 1회: 글이 접혀요.", review_required: "위반 2회: 새 글은 승인을 기다려요.", forum_banned: "위반 3회: 더 이상 심사위원실에 글을 쓸 수 없어요." },
      },
      responder: { titulo: "답글 달기", publicando: "올리는 중…", publicar: "답글 올리기" },
    },
    /** Avisos de un campo mal llenado; `campo` es uno de `campos`. */
    largo: {
      falta: (campo: string) => `${campo}: 내용을 입력해 주세요.`,
      corto: (campo: string, minimo: number) => `${campo}: ${minimo}자 이상 써 주세요.`,
      largo: (campo: string, maximo: number, lleva: number) =>
        `${campo}: ${maximo}자까지 쓸 수 있어요 (지금 ${lleva}자).`,
    },
    campos: {
      comentario: "댓글",
      titulo: "제목",
      mensaje: "메시지",
      respuesta: "답글",
      motivo: "사유",
      pregunta: "질문",
      nombre: "이름",
      porQue: "이유",
    },
  },

  /** El ciclo de un ranking: postular (후보 추천), curar (큐레이션), lista final (최종 명단). */
  ciclo: {
    titulo: {
      fundadora: "창립 명단을 함께 만들어요",
      nuevos: "새 후보 라운드",
      sinRonda: "명단은 이렇게 만들어져요",
    },
    /** Qué le dice la página a un fan sobre la ronda, en una frase. */
    frase: {
      proxima: (fecha: string) => `새 후보를 추천하는 다음 라운드는 ${fecha}에 열려요.`,
      sinRonda: "지금은 후보를 추천할 라운드가 없어요.",
      abre: (fecha: string) => `라운드는 ${fecha}에 열려요.`,
      /** `falta` llega ya escrito: "3일" o "하루 미만". */
      postular: (falta: string) => `지금 후보를 추천할 수 있어요. 마감까지 ${falta} 남았어요.`,
      porCerrar: "운영팀이 곧 최종 명단을 확정해요.",
      curando: (falta: string) =>
        `운영팀이 후보 추천을 검토하고 있어요. 최종 명단 확정까지 ${falta} 남았어요.`,
      cerrada: "이 라운드의 최종 명단은 이미 확정됐어요.",
    },
    postulaciones: "이번 라운드의 후보 추천",
    nadie: "아직 아무도 추천하지 않았어요.",
    primera: "첫 번째로 추천해 보세요.",
    nota: (etapa: string, diasParaPostular: number, diasParaCurar: number) =>
      `단계: ${etapa}. 임시 일정: 후보 추천 ${diasParaPostular}일, 큐레이션 ${diasParaCurar}일. `
      + "운영해 보면서 조정해요. 후보 추천과 응원은 무료이고 블록체인에 올라가지 않아요.",
    cinta: {
      etiqueta: (ronda: number, avance: number) => `${ronda}라운드: 전체 일정의 ${avance}% 진행`,
      postular: "후보 추천",
      curar: "큐레이션",
      hasta: (fecha: string) => `${fecha}까지`,
      listaFinal: "최종 명단",
      hoy: "오늘",
    },
    estados: {
      pending: "결정 전",
      approved: "승인",
      merged: "다른 추천과 합침",
      rejected: "반려",
      withdrawn: "철회",
    },
    fila: {
      apoyos: (n: number) => `응원 ${cuenta(n, "개")}`,
      apoyas: "응원 중",
      apoyar: "응원하기",
      motivoDelEquipo: (motivo: string) => `운영팀의 사유: ${motivo}`,
      retirar: "내 추천 철회하기",
      confirmarRetiro: (nombre: string) => `${nombre} 후보 추천을 철회할까요?`,
      oculta: "모더레이터가 숨긴 후보 추천",
    },
    curar: {
      aprobar: "승인하기",
      juntarCon: "다른 추천과 합치기",
      juntar: "합치기",
      rechazar: "반려하기",
      slug: "후보의 짧은 이름 (표에 기록되고, 나중에 바꿀 수 없어요)",
      seJunta: "합칠 대상",
      motivo: "사유 (공개돼요)",
      cancelar: "취소",
      slugMalo: "짧은 이름에는 영문 소문자, 숫자, 하이픈만 쓸 수 있어요.",
      eligeCual: "어느 추천과 합칠지 골라 주세요.",
    },
    postular: {
      titulo: "후보 추천하기",
      nombre: "이름",
      porQue: "이 랭킹에 들어가야 하는 이유",
      nota: "추천하면 이야기를 나눌 스레드가 열려요. 추천과 동시에 응원도 하게 돼요.",
      postulando: "추천하는 중…",
      postular: "추천하기",
    },
    cierre: {
      fuerte: "큐레이션이 끝났어요.",
      texto: (fundadora: boolean) => (fundadora
        ? "명단을 확정하면 승인된 후보들이 경쟁을 시작하고 첫 시즌이 막을 올려요."
        : "명단을 확정하면 승인된 후보들이 경쟁을 시작해요."),
      boton: "최종 명단 확정하기",
      confirmar: "최종 명단을 확정할까요? 승인된 후보들이 지금부터 경쟁을 시작하고, 되돌릴 수 없어요.",
    },
    huella: {
      resumen: (ronda: number, publicada: boolean) =>
        `${ronda}라운드 최종 명단의 해시${publicada ? ": XRPL에 게시됨" : ""}`,
      /** `{fecha}` y `{huella}` llegan como piezas. */
      cerrada:
        "명단은 {fecha}에 확정됐어요. SHA-256 해시: {huella}. 누구나 아래 텍스트로 해시를 다시 계산해 볼 수 있어요.",
      publicada: "XRPL Testnet에 게시됐어요. 트랜잭션: {tx}",
      publica:
        "프로젝트 계정으로 Xaman에서 해시를 게시하세요. 아무것도 바꾸지 않는 AccountSet이라서 "
        + "Testnet의 네트워크 수수료만 들어요.",
      esperando: "서명을 기다리는 중…",
      boton: "XRPL에 해시 게시하기",
      abrir: "Xaman 열고 서명하기",
      yaPublicada: "이미 게시했나요? 트랜잭션 ID를 붙여 넣으세요",
      comprobar: "확인하기",
      sinPublicar: "아직 블록체인에 게시되지 않았어요.",
      noPuede: "이 지갑으로는 해시를 게시할 수 없어요. 프로젝트 계정으로 Xaman을 사용하세요.",
      faltaCuenta: "서버 설정에 프로젝트 계정이 없어요.",
      sinFirma: "서명하지 않았어요. 해시는 아직 게시되지 않은 상태예요.",
      /** `problema` llega sin su punto final. */
      espera: (problema: string) =>
        `${problema}. 새 트랜잭션이라면 몇 초 기다렸다가 다시 확인해 보세요.`,
    },
  },

  /** La página de moderación: la cola del equipo, sus herramientas y el registro público. */
  moderacion: {
    /** La revisión de las traducciones del catálogo (docs/TRADUCCION.md). */
    traducciones: {
      tituloDePagina: "카탈로그 번역",
      titulo: "카탈로그 번역",
      entrada: "랭킹 질문과 네트워크 이름은 스페인어로 쓰여 있어요. 여기서 스태프가 언어별 번역을 검토해요. 검토하지 않은 번역은 사이트에 자동 번역으로 표시돼요.",
      soloStaff: "번역 검토는 스태프만 할 수 있어요.",
      idioma: "언어",
      filtro: "보기",
      pendientes: "검토 대기",
      todas: "전체",
      cargando: "번역 불러오는 중…",
      nada: "이 언어로 검토할 항목이 없어요.",
      original: "원문",
      dondeSale: "표시 위치",
      traduccion: "번역",
      aprobar: "저장하고 승인",
      guardado: "저장했어요.",
      estados: {"missing": "번역 없음", "draft": "자동 번역 초안", "reviewed": "검토 완료"},
      cuenta: "검토 완료 {revisadas}개, 초안 {borradores}개, 번역 없음 {faltan}개.",
      mes: "심사위원실 번역: 이번 달 {tope}자 중 {usado}자.",
      apagada: "심사위원실 번역이 꺼져 있어요. 제공자 키가 없어요.",
    },
    tituloDePagina: "심사위원실 모더레이션",
    titulo: "모더레이션",
    entrada:
      "메시지는 바로 올라가고 검토는 나중에 해요. 숨긴 글은 지워지지 않고, 모든 결정은 사유와 함께 여기에 남아요. "
      + "누가 신고했는지는 절대 공개하지 않아요.",
    pausas: "일시 정지",
    equipo: { titulo: "운영팀", vacio: "아직 지정된 사람이 없어요." },
    registro: {
      titulo: "공개 기록",
      vacio: "아직 결정이 없어요.",
      porque: (motivo: string) => ` (사유: “${motivo}”)`,
      /** `quien` es una dirección abreviada: sin partícula detrás. */
      decidio: (rol: string, quien: string, hace: string) => `. ${rol} ${quien} 결정, ${hace}.`,
      automatico: (hace: string) => `. 자동 처리, ${hace}.`,
      /**
       * Cada decisión, con `{que}` en el lugar de aquello sobre lo que se decidió.
       * Van como anotaciones de registro ("… 숨김"), que no piden partícula tras {que}.
       */
      acciones: {
        hide: "{que} 숨김",
        restore: "{que} 다시 표시",
        lock: "{que} 답글 잠금",
        unlock: "{que} 답글 다시 열림",
        auto_hide: "{que} 신고 누적으로 자동 숨김",
        set_role: "{que} 역할 변경",
        mute: "{que} 일시 정지",
        unmute: "{que} 일시 정지 해제",
        ranking_created: "랭킹 생성: {que}",
        round_opened: "라운드 시작: {que}",
        nomination_approved: "후보 추천 승인: {que}",
        nomination_merged: "후보 추천 합침: {que}",
        nomination_rejected: "후보 추천 반려: {que}",
        round_closed: "명단 확정: {que}",
        list_anchored: "XRPL에 해시 게시: {que}",
        translation_saved: "{que} 검토",
        fault: "{que}의 위반 확인",
        remove: "{que} 삭제",
        approve: "{que} 승인",
        warn_wallets: "{que}에 경고",
        ban_wallets: "{que} 퇴출",
        lift_sanction: "{que}의 제재 해제",
        unlist_funder: "{que}를 블랙리스트에서 제외",
        nickname_reset: "{que}의 닉네임을 초기화",
      },
      objetos: {
        translation: "카탈로그 번역",
        post: "메시지",
        thread: "스레드",
        member: "지갑",
        ranking: "랭킹",
        nomination: "후보 추천",
        wallet: "지갑 그룹",
      },
      ronda: (n: number) => `${n}라운드`,
      /** En lugar del nombre de una postulación cuyo hilo está oculto. */
      oculta: "(모더레이터가 숨김)",
    },
    cola: {
      titulo: "검토 대기",
      vacio: "검토를 기다리는 신고가 없어요.",
      reportes: (n: number) => `신고 ${cuenta(n, "건")}`,
      /** `{reportes}` y `{hilo}` llegan como piezas. */
      enHilo: "스레드 {hilo}: {reportes}",
      enMensaje: "{hilo} 스레드의 메시지: {reportes}",
      yaOculto: " (이미 숨김)",
      /** Cuántos de esos reportes son de wallets nuevas (no suman para ocultar). */
      nuevas: (n: number) => ` (그중 ${cuenta(n, "건")}은 새 지갑의 신고라 숨김 기준에 들지 않아요)`,
      sinTexto: "내용 없음",
      detalle: (motivos: string) => `사유: ${motivos}. 작성자: {autor}.`,
    },
    /** Los reportes de un toque, solo para el equipo (docs/REPORTE_RAPIDO.md). */
    senales: {
      titulo: "빠른 신호",
      nota: (dias: number) => `한 번 눌러 보낸 신고예요. 누른 횟수가 아니라 사람 수를 세고, 아무것도 숨기지 않아요. ${cuenta(dias, "일")} 뒤에 삭제돼요.`,
      apagado: "신고 버튼이 꺼져 있어요.",
      resumen: (personas: number, cosas: number) => `지난 24시간 동안 ${cuenta(personas, "명")}. 살펴볼 항목 ${cuenta(cosas, "개")}.`,
      vacio: "살펴볼 신호가 없어요.",
      /** `{que}` llega como pieza. */
      tipos: {
        ranking: "랭킹: {que}", candidate: "후보: {que}", thread: "스레드: {que}", post: "메시지: {que}", image: "이미지: {que}",
      },
      personas: (n: number, dia: number, hora: number) => `${cuenta(n, "명")}: 지난 24시간 ${cuenta(dia, "명")}, 지난 1시간 ${cuenta(hora, "명")}`,
      sinCuenta: (n: number) => `계정 없음 ${cuenta(n, "명")} (하루에 한 번씩 세요)`,
      autor: "작성자: {autor}",
      otras: (n: number) => `같은 작성자의 다른 항목 ${cuenta(n, "개")}에도 신호가 있어요`,
      formales: (n: number) => `사유가 있는 신고 ${cuenta(n, "건")}, “검토 대기”에 있어요`,
      /** `{origen}` llega como pieza. */
      mismoOrigen: (n: number) => `신고한 지갑 중 ${cuenta(n, "개")}의 자금 출처가 {origen}이에요. 한 무리일 수 있어요.`,
      origenDelAutor: (n: number) => `지갑 ${cuenta(n, "개")}가 작성자와 자금 출처가 같아요.`,
      sinLeer: (n: number) => `아직 자금 출처를 읽지 않은 지갑 ${cuenta(n, "개")}. 아래 “지갑 농장”에서 읽을 수 있어요.`,
      quienes: (n: number) => `신고한 지갑 ${cuenta(n, "개")}`,
      sancionada: "퇴출됨",
      mas: (n: number) => `외 ${cuenta(n, "개")}`,
      detalle: (idiomas: string, paginas: string) => [idiomas && `언어: ${idiomas}.`, paginas && `페이지: ${paginas}.`].filter(Boolean).join(" "),
      cuando: (primero: string, ultimo: string) => `처음: ${primero}. 최근: ${ultimo}.`,
      yaOculto: "이미 숨김",
      revisado: "확인함으로 표시",
    },
    /** Granjas de wallets: quien finge ser muchos (docs/SANCIONES.md). */
    sanciones: {
      titulo: "지갑 농장",
      nota: "같은 계정에서 자금을 받아 함께 투표하는 지갑들이에요. 증거가 아니라 팀을 위한 신호예요. 거래소와 Testnet 파우셋은 많은 진짜 팬에게 자금을 줘요. 먼저 경고하고, 그다음 퇴출해요.",
      leer: "체인에서 자금 출처 읽기",
      pendientes: (n: number) => `아직 자금 출처를 읽지 않은 지갑: ${numero(n)}개.`,
      leidas: (n: number, con: number) => `${numero(n)}개를 확인했고, ${numero(con)}개는 자금 출처가 있어요.`,
      vacio: "같은 자금 출처로 투표하는 지갑 그룹이 없어요.",
      /** `{fondeo}` llega como pieza. */
      grupo: (wallets: number, gratis: number, pagados: number) =>
        `{fondeo}가 자금을 댄 지갑 ${numero(wallets)}개: 무료 표 ${numero(gratis)}, 유료 표 ${numero(pagados)}.`,
      motivo: "이유 (지갑에 보여요)",
      advertir: "이 그룹에 경고",
      expulsar: "이 그룹을 퇴출하고 자금 출처를 블랙리스트에 올리기",
      confirmar: "퇴출에는 두 번째 기회가 없고 모든 표를 다시 세요. 이 지갑들을 퇴출할까요?",
      enLista: "자금 출처가 블랙리스트에 있음",
      sancionadas: "제재된 지갑",
      advertida: "경고됨",
      expulsada: "퇴출됨",
      quitar: "해제 (팀의 실수)",
      listaNegra: "블랙리스트의 자금 출처",
      sacar: "제외 (팀의 실수)",
      hecho: "완료했어요.",
    },
    admin: "관리자 도구",
    ranking: {
      titulo: "랭킹 만들기",
      nota:
        "만들면 창립 라운드가 열려요. 후보 추천 14일, 큐레이션 7일이에요 (임시). "
        + "짧은 이름은 표에 기록되기 때문에 나중에 바꿀 수 없어요.",
      comunidad: "커뮤니티",
      comunidadEjemplo: "드래곤",
      comunidadCorta: "커뮤니티의 짧은 이름",
      comunidadCortaEjemplo: "dragons",
      pregunta: "랭킹의 질문",
      preguntaEjemplo: "가장 무시무시한 드래곤은?",
      corto: "랭킹의 짧은 이름",
      cortoEjemplo: "most-feared",
      descripcion: "설명 (선택)",
      crear: "만들고 후보 추천 열기",
      comunidadMala: "커뮤니티에는 영문 소문자, 숫자, 하이픈으로 된 짧은 이름이 필요해요.",
      rankingMalo: "랭킹에는 영문 소문자, 숫자, 하이픈으로 된 짧은 이름이 필요해요.",
    },
    nombrar: {
      titulo: "모더레이터 지정",
      wallet: "지갑",
      motivo: "사유 (선택, 공개돼요)",
      boton: "지정하기",
      quitar: "모더레이터 해제하기",
    },
    pausa: {
      titulo: "지갑 일시 정지",
      nota: "일시 정지 동안에는 글쓰기, 후보 추천, 신고를 할 수 없고, 모더레이터라면 관리도 할 수 없어요. 읽기는 할 수 있어요. 모더레이터는 관리자만 일시 정지할 수 있어요.",
      wallet: "지갑",
      dias: "일수 (0이면 일시 정지 해제)",
      motivo: "사유 (공개돼요)",
      pausada: (n: number) => `${dias(n)} 동안 일시 정지했어요.`,
      quitada: "일시 정지를 해제했어요.",
      guardar: "일시 정지 저장하기",
    },
  },

  /** La guía para crear una wallet de prueba. `{b:…}` va en negritas. */
  guia: {
    titulo: "내 지갑과 첫 투표",
    descripcion:
      "초보자 가이드: 지갑이 무엇인지, XRPL Testnet에서 Xaman으로 무료 지갑을 만드는 방법, voteRanking에서 첫 투표를 하는 방법이에요.",
    entrada:
      "블록체인이나 암호화폐를 하나도 몰라도 괜찮아요. 여기서 처음부터 한 단계씩 설명해 드릴게요. "
      + "지금은 모든 것이 연습용 네트워크에서 이루어져요. 진짜 돈을 쓰지 않고, 아무것도 살 필요가 없어요.",
    palabras: {
      titulo: "먼저, 여덟 가지 단어",
      entrada: "이 가이드와 Xaman에서 보게 될 단어들이에요. 뜻은 이래요.",
      lista: [
        {
          palabra: "블록체인",
          explicacion:
            "수천 대의 컴퓨터가 함께 쓰는 거대한 공책이에요. 한 번 적힌 내용은 지우거나 바꿀 수 없고, "
            + "누구나 읽을 수 있어요. 그래서 아무도 표로 속임수를 쓸 수 없어요.",
        },
        {
          palabra: "XRPL",
          explicacion: "voteRanking이 쓰는 공책의 이름, XRP Ledger예요. 여기서 쓰는 돈을 XRP라고 해요.",
        },
        {
          palabra: "Testnet",
          explicacion:
            "XRPL의 연습용 복사본이에요. 똑같이 작동하지만 XRP는 장난감 돈이라 가치가 없고 무료로 받을 수 있어요.",
        },
        {
          palabra: "지갑",
          explicacion:
            "나만의 디지털 지갑이에요. XRP를 보관하고 서명할 수 있게 해 줘요. {b:Xaman}은 휴대폰용 무료 지갑 앱이에요.",
        },
        {
          palabra: "주소",
          explicacion:
            "지갑의 공개 이름으로, 계좌번호 같은 거예요. 알파벳 r로 시작해요. 다른 사람에게 보여 줘도 괜찮아요.",
        },
        {
          palabra: "비밀 키",
          explicacion:
            "지갑의 열쇠로, 지갑을 되찾을 때 써요. Xaman은 이걸 {b:비밀 숫자}로 줘요. "
            + "6자리 숫자 8줄이에요. 그걸 가진 사람이 내 지갑을 가져가요. {b:절대 아무에게도 보여 주지 마세요}.",
        },
        {
          palabra: "서명",
          explicacion:
            "휴대폰으로 \"네, 제가 한 거예요\"라고 말하는 거예요. 모든 표는 Xaman에서 서명하고, 내 서명 없이는 아무도 나 대신 투표할 수 없어요.",
        },
        {
          palabra: "포셋(faucet)",
          explicacion: "테스트용 XRP를 무료로 주는 페이지예요. 필요할 때 트는 수도꼭지 같은 거예요.",
        },
      ],
    },
    pasos: {
      titulo: "여섯 단계로 지갑 만들기",
      lista: [
        "공식 앱스토어에서 휴대폰에 {xaman:Xaman}을 설치하세요. 무료예요.",
        "Xaman을 열고 새 계정을 만드세요. 연습용으로만 쓰고, 진짜 XRP가 든 계정은 쓰지 마세요. {cuenta:Xaman 도움말}(영어)에서 단계별로 볼 수 있어요.",
        "Xaman이 비밀 숫자(6자리 숫자 8줄)를 보여 줘요. 종이에 적어서 잘 보관하세요. "
        + "{b:사진을 찍거나 공유하지 마세요}. voteRanking도, 어떤 고객지원도 절대 물어보지 않아요.",
        "테스트 모드를 켜세요. Xaman에서 {b:Settings}, {b:Advanced}를 차례로 열고 {b:Developer mode}를 켜요.",
        "연습용 네트워크로 바꾸세요. {b:Home}에서 오른쪽 위 네트워크 버튼을 누르고 {b:XRPL Testnet}을 고르세요.",
        "테스트용 XRP를 받으세요. {b:Home}에서 {b:Activate your account}, 이어서 {b:Activate account}를 누르세요. "
        + "곧 장난감 XRP가 들어와요(보통 1,000개). 안 나오면 주소를 복사해서 "
        + "{grifo:xrpl.org의 테스트용 XRP 포셋}을 열고 {b:Testnet}을 고른 뒤 {b:Get Test XRP}를 누르세요.",
      ],
      nota:
        "메뉴 이름이 영어인 건 Xaman에서 그렇게 나오기 때문이에요. "
        + "다른 부분이 있으면 {ayuda:Xaman 공식 도움말}을 따라 주세요.",
    },
    mas: {
      titulo: "알아 두면 좋아요",
      texto: "지갑은 voteRanking에서만 쓰는 게 아니에요. 송금하거나 다른 XRP Ledger 앱에 로그인할 때도 써요. 디지털 신분증과 졸업장도 개발되고 있어요.",
    },
    voto: {
      titulo: "첫 투표",
      lista: [
        "voteRanking에서 랭킹을 열고, 좋아하는 후보 옆의 {b:투표하기}를 누르세요.",
        "{b:Xaman 연결하기}를 누르세요. 컴퓨터에서는 QR 코드가 나오니 Xaman으로 찍으세요. 휴대폰에서는 페이지에서 Xaman이 열려요.",
        "{b:…에 내 무료 표 주기}를 고르세요. 시즌마다 첫 표는 무료예요.",
        "Xaman이 서명할 내용을 보여 줘요. 두 가지를 확인하세요. {b:XRPL Testnet}이라고 적혀 있는지, "
        + "금액이 아주 작은지(무료 표는 0.000001 XRP).",
        "모두 괜찮으면 밀어서 서명하세요. 뭔가 이상하면 취소하세요. 아무것도 보내지지 않아요.",
        "voteRanking으로 돌아가세요. 먼저 {b:서명 완료!}가 보이고, 몇 초 뒤 {b:투표 확정!}이 떠요. 이제 투표 끝!",
      ],
      pagado:
        "좋아하는 후보를 더 밀어주고 싶나요? 테스트용 XRP로 유료 표를 더할 수 있어요. "
        + "한 표마다 조금씩 비싸지고, 서명하기 전에 페이지가 가격을 알려 줘요.",
    },
    cuidado: {
      titulo: "나를 지키는 세 가지 규칙",
      lista: [
        "비밀 키는 나만의 것이에요. 누가 달라고 하면 함정이에요.",
        "voteRanking은 내 키를 절대 보지 못해요. 보이는 건 주소와 내가 서명한 표뿐이에요.",
        "이해한 것만 서명하세요. Xaman에 다른 네트워크나 다른 금액이 나오면 취소하세요.",
      ],
    },
    dudas: {
      titulo: "자주 묻는 질문",
      lista: [
        {
          pregunta: "투표하는 데 돈이 드나요?",
          respuesta:
            "랭킹마다 시즌 첫 표는 무료이고 옮길 수 있어요. 그다음 표는 돈으로서 가치가 없는 "
            + "테스트용 XRP로 내요. 한 표는 누구에게 투표하는지 적힌 메모가 붙은 Testnet의 아주 작은 결제예요. "
            + "그래서 누구나 표를 셀 수 있어요.",
        },
        {
          pregunta: "무료인데 왜 Xaman에 XRP를 보낸다고 나오나요?",
          respuesta:
            "표가 공책에 적히려면 메모가 붙은 결제로 가야 하기 때문이에요. "
            + "무료 표는 네트워크가 받는 가장 작은 금액인 0.000001 테스트용 XRP와, 그만큼 작은 수수료만 보내요.",
        },
        {
          pregunta: "지갑 없이도 둘러볼 수 있나요?",
          respuesta:
            "네. 랭킹, 차트, 기록 모두 아무것도 연결하지 않고 볼 수 있어요. 지갑은 투표할 때만 써요.",
        },
        {
          pregunta: "휴대폰을 잃어버리면요?",
          respuesta:
            "새 휴대폰에 Xaman을 설치하고 비밀 숫자로 지갑을 되찾으면 돼요. 숫자가 없으면 되찾을 방법이 없어요. "
            + "그래서 종이에 적어 두는 거예요.",
        },
        {
          pregunta: "\"s\"로 시작하는 키를 봤어요. 제 키인가요?",
          respuesta:
            "비밀 키는 계정을 어디서 만들었는지에 따라 세 가지 모양이 있어요. Xaman은 6자리 숫자 8줄을 줘요. "
            + "xrpl.org 포셋에서 새 계정을 만들면 \"s\"로 시작하는 키가 나와요. 다른 지갑은 12개나 24개 단어로 된 "
            + "문구를 줘요. Xaman에서 계정을 만들었다면 내 키는 그 숫자예요. 포셋의 \"s\" 키는 다른 계정의 키예요. "
            + "셋 다 똑같이 잘 지키고, 누구에게도 보여 주지 마세요.",
        },
        {
          pregunta: "voteRanking은 내 지갑에서 무엇을 보나요?",
          respuesta: "공개 주소와 서명한 표, 그리고 직접 알려 준 닉네임과 연령대만 봐요. 키는 절대 보지 않아요. 서명은 Xaman 안에서 이루어져요.",
        },
      ],
    },
    aprender: {
      titulo: "궁금한가요? 어떻게 돌아가는지 알아보세요",
      texto: "XRPL에는 {glosario:블록체인 용어집}과 {curso:기초 강좌}가 있어요(영어). {explorador:Testnet 탐색기}를 열면 결제가 기록되는 모습도 볼 수 있어요.",
    },
    verRankings: "랭킹 보기",
  },

  /** La página de muestra de la identidad "Verbena". */
  identidad: {
    titulo: "아이덴티티: Verbena",
    descripcion: "voteRanking의 모습과 소리를 소개해요. 색, 글꼴, 로고, 소리, 그리고 직접 그린 이미지까지.",
    encabezado: "Verbena: voteRanking은 이렇게 보이고 이렇게 들려요",
    entrada:
      "동네 축제의 밤이에요. 파펠 피카도(papel picado, 종이를 오려 만든 멕시코 장식), 깃발 장식, 그리고 마림바. "
      + "이 페이지는 아이덴티티 견본이에요. 여기서 보고 듣는 것이 사이트 전체에서 그대로 쓰여요.",
    marca: {
      titulo: "로고",
      nota: "파펠 피카도로 만든 시상대예요. 막대 세 개에 1위, 2위, 3위의 색을 입혔어요.",
    },
    colores: {
      titulo: "색",
      nombres: {
        noche: "밤",
        noche2: "깊은 밤",
        papel: "종이",
        cempasuchil: "셈파수칠(금잔화)",
        turquesa: "터키석",
        rosa: "분홍",
        jacaranda: "자카란다",
        lima: "라임",
      },
      usos: {
        noche: "사이트 전체의 배경이에요.",
        noche2: "그 위에 열리는 것들: 시트와 알림.",
        papel: "글자.",
        cempasuchil: "1위와 주요 버튼.",
        turquesa: "2위와 링크.",
        rosa: "3위와 오류 알림.",
        jacaranda: "카드와 차트의 안내선.",
        lima: "잘된 일: 서명된 표, 확정된 표.",
      },
      graficas: "차트의 색",
      graficasNota: "후보마다 이 열 가지 색 중 하나를 받아서 늘 같은 색으로 나와요.",
      graficasEtiqueta: "차트에 쓰는 열 가지 색",
    },
    letra: {
      titulo: "글꼴",
      titular: "심사위원은 바로 여러분",
      titularNota: "Bricolage Grotesque. 좁고 굵은 글꼴로, 제목과 순위에 써요.",
      texto: "좋아하는 것들의 순위에 투표하세요. 모든 표는 블록체인에 기록되어 누구나 볼 수 있어요.",
      textoNota:
        "본문은 Atkinson Hyperlegible Next로 읽어요. 어떤 글자도 다른 글자와 헷갈리지 않도록 그려진 글꼴이에요.",
    },
    sonido: {
      titulo: "소리",
      nota: "마림바, 손뼉, 셰이커가 모두 사장조로 울려요. 소리는 브라우저에서 바로 만들어져요. 오디오 파일은 없어요.",
    },
    sonidos: {
      nombres: {
        tocar: "버튼 누르기",
        cambiar: "보기 전환",
        sube: "누군가 순위 상승",
        baja: "누군가 순위 하락",
        firmado: "서명된 표",
        confirmado: "확정된 표",
        masPeso: "무게가 더 실린 표",
        muchoPeso: "무게가 많이 실린 표",
        cuentaAtras: "카운트다운",
        ultimoPaso: "카운트다운의 마지막 걸음",
        despedida: "주제의 작별",
        gracias: "응원에 대한 감사",
      },
      fiesta: "축제 전체 보기",
      despedida: "작별 보기",
      gracias: "응원 감사 보기",
    },
    /** 이 페이지에 나오는 각 후보의 이름(카탈로그는 영어로 보관). */
    nombres: {
      "mercury-planet": "수성",
      venus: "금성",
      earth: "지구",
      mars: "화성",
      jupiter: "목성",
      saturn: "토성",
      uranus: "천왕성",
      neptune: "해왕성",
      pluto: "명왕성(왜행성)",
      octopus: "문어",
      "monarch-butterfly": "제왕나비",
      axolotl: "아홀로틀",
      "blue-whale": "대왕고래",
      hummingbird: "벌새",
      sunflower: "해바라기",
      dahlia: "달리아",
      "lotus-flower": "연꽃",
      watermelon: "수박",
      strawberry: "딸기",
      avocado: "아보카도",
      hydrogen: "수소",
      gold: "금",
      orion: "오리온자리",
      "milky-way": "은하수",
      jaguar: "재규어",
      jacaranda: "자카란다",
      mole: "몰레",
      mango: "망고",
      blue: "파랑",
      spiral: "나선",
      pi: "원주율 (π)",
      dragon: "드래곤",
      silence: "고요",
      spring: "봄",
      friday: "금요일",
      sunday: "일요일",
      tardigrade: "완보동물",
      raven: "큰까마귀",
      elephant: "코끼리",
      "golden-eagle": "검독수리",
      rose: "장미",
      orchid: "난초",
      poinsettia: "포인세티아",
      banana: "바나나",
      pineapple: "파인애플",
      guava: "구아바",
      pitaya: "피타야",
      "montezuma-cypress": "몬테수마 사이프러스",
      sequoia: "세쿼이아",
      baobab: "바오바브나무",
      oak: "참나무",
      "weeping-willow": "수양버들",
      "olive-tree": "올리브나무",
      "big-dipper": "북두칠성",
      cassiopeia: "카시오페이아자리",
      scorpius: "전갈자리",
      "southern-cross": "남십자자리",
      pleiades: "플레이아데스성단",
      helium: "헬륨",
      carbon: "탄소",
      oxygen: "산소",
      iron: "철",
      silver: "은",
      "mercury-element": "수은",
      silicon: "규소",
      uranium: "우라늄",
      red: "빨강",
      green: "초록",
      yellow: "노랑",
      purple: "보라",
      orange: "주황",
      "mexican-pink": "멕시칸 핑크",
      black: "검정",
      circle: "원",
      triangle: "삼각형",
      square: "정사각형",
      hexagon: "육각형",
      sphere: "구",
      fractal: "프랙털",
      zero: "영",
      "number-e": "자연상수 e",
      "golden-ratio": "황금비(φ)",
      seven: "칠",
      infinity: "무한대(∞)",
      "imaginary-unit": "허수 단위(i)",
      one: "일",
      "rain-on-the-roof": "지붕 위의 빗소리",
      "ocean-waves": "바다의 파도",
      "babys-laugh": "아기의 웃음소리",
      "crackling-fire": "타닥타닥 타는 불",
      "birds-at-dawn": "새벽의 새소리",
      "wind-in-the-trees": "나무 사이로 부는 바람",
      "distant-bells": "멀리서 울리는 종소리",
      summer: "여름",
      autumn: "가을",
      winter: "겨울",
      "rainy-season": "우기",
      monday: "월요일",
      tuesday: "화요일",
      wednesday: "수요일",
      thursday: "목요일",
      saturday: "토요일",
      phoenix: "불사조",
      kraken: "크라켄",
      minotaur: "미노타우로스",
      griffin: "그리핀",
      siren: "세이렌",
      unicorn: "유니콘",
      "great-pyramid-of-giza": "기자의 대피라미드",
      "hanging-gardens-of-babylon": "바빌론의 공중정원",
      "colossus-of-rhodes": "로도스의 거상",
      "lighthouse-of-alexandria": "알렉산드리아의 등대",
      "temple-of-artemis": "아르테미스 신전",
      "statue-of-zeus": "올림피아의 제우스상",
      "mausoleum-at-halicarnassus": "할리카르나소스의 마우솔레움",
      "tacos-al-pastor": "타코스 알 파스토르",
      pozole: "포솔레",
      "chiles-en-nogada": "칠레스 엔 노가다",
      tamales: "타말레스",
      paella: "파에야",
      ramen: "라멘",
      "neapolitan-pizza": "나폴리 피자",
      ceviche: "세비체",
      couscous: "쿠스쿠스",
      flan: "플란",
      churros: "추로스",
      "rice-pudding": "라이스 푸딩",
      "tres-leches-cake": "트레스 레체스 케이크",
      baklava: "바클라바",
      tiramisu: "티라미수",
      "ice-cream": "아이스크림",
      c: "C",
      "c-plus-plus": "C++",
      lisp: "Lisp",
      fortran: "Fortran",
      cobol: "COBOL",
      assembly: "어셈블리어",
      ed: "ed",
      cvs: "CVS",
      "final-final-v2-folder": "“final_final_v2” 폴더",
      tabs: "탭",
      "two-spaces": "스페이스 2칸",
      "four-spaces": "스페이스 4칸",
      "eight-spaces": "스페이스 8칸",
      "off-by-one": "오프 바이 원 오류",
      "null-pointer": "널 포인터",
      "race-condition": "경쟁 상태",
      "memory-leak": "메모리 누수",
      heisenbug: "하이젠버그",
      "time-zones": "시간대",
      "works-on-my-machine": "“제 컴퓨터에서는 되는데요”",
      "buffer-overflow": "버퍼 오버플로",
      "rubber-duck": "고무 오리에게 설명하기",
      "print-everywhere": "여기저기 print 찍기",
      debugger: "디버거",
      "sleep-on-it": "자고 나서 다시 보기",
      "read-the-code": "차분히 코드 읽기",
      "ask-a-colleague": "동료에게 물어보기",
      "rewrite-everything": "전부 지우고 다시 쓰기",
      coffee: "커피",
      tea: "차",
      mate: "마테차",
      water: "물",
      horchata: "오르차타",
      "hot-chocolate": "핫초코",
      "energy-drink": "에너지 드링크",
      abacus: "주판",
      "jacquard-loom": "자카드 직기",
      "analytical-engine": "해석 기관",
      "turing-machine": "튜링 기계",
      eniac: "ENIAC",
      transistor: "트랜지스터",
      "slide-rule": "계산자",
      "euclids-algorithm": "유클리드 호제법",
      "sieve-of-eratosthenes": "에라토스테네스의 체",
      "binary-search": "이진 탐색",
      quicksort: "퀵 정렬",
      "dijkstras-algorithm": "데이크스트라 알고리즘",
      "fast-fourier-transform": "고속 푸리에 변환",
      "gradient-descent": "경사 하강법",
      array: "배열",
      "linked-list": "연결 리스트",
      "hash-table": "해시 테이블",
      "binary-tree": "이진 트리",
      graph: "그래프",
      stack: "스택",
      heap: "힙",
      "legacy-code": "“레거시 코드”",
      "deploy-on-friday": "“금요일에 배포할게요”",
      "small-change": "“간단한 변경이에요”",
      "got-five-minutes": "“5분만 시간 있어요?”",
      "it-works-dont-touch-it": "“돌아가니까 건드리지 마”",
      "we-will-migrate": "“마이그레이션합시다”",
      "hash-function": "해시 함수",
      "digital-signature": "디지털 서명",
      "merkle-tree": "머클 트리",
      "elliptic-curve": "타원 곡선",
      "zero-knowledge-proof": "영지식 증명",
      multisignature: "다중 서명",
      "public-key-cryptography": "공개 키 암호",
      "proof-of-work": "작업 증명",
      "proof-of-stake": "지분 증명",
      "validator-list-consensus": "검증자 목록에 의한 합의",
      "byzantine-fault-tolerance": "비잔틴 장애 허용",
      "proof-of-authority": "권한 증명",
      "directed-acyclic-graph": "방향성 비순환 그래프",
      hodl: "HODL",
      gm: "gm",
      wagmi: "WAGMI",
      "not-your-keys": "“내 키가 아니면 내 코인이 아니다”",
      wen: "“wen”",
      "few-understand": "“이해하는 자는 소수”",
      "to-the-moon": "“투 더 문”",
      "lost-recovery-phrase": "복구 문구 분실",
      "wrong-address": "잘못된 주소로 송금",
      "forgotten-destination-tag": "목적지 태그 누락",
      "fake-site-signature": "가짜 사이트에서 서명",
      "paying-more-in-fees": "보낸 금액보다 비싼 수수료",
      "key-in-a-screenshot": "키를 스크린숏에 보관",
    },
    imagenes: {
      titulo: "직접 그린 이미지",
      nota: (n: number) =>
        `프로젝트가 직접 그린 그림이에요. 둥근 창이 난 파펠 피카도 종이 같은 모양이에요. 먼저 ${n}점을 소개해요.`,
    },
    emblemas: {
      titulo: "엠블럼",
      nota:
        "후보에게 아직 그림이 없으면 엠블럼을 달아요. 같은 종이에, 후보 이름에서 만들어지는 꽃무늬를 "
        + "오려 낸 거예요. 같은 후보는 늘 같은 엠블럼을 달아요.",
    },
  },

  permanencia: {
    /** `{nombre}` es el candidato del que se habla y `{rival}` el que tiene enfrente. Sin partículas pegadas a los nombres. */
    rivalidad: {
      lider: (ventaja: number) => `{nombre}: 1위예요. {rival}보다 ${votos(ventaja)} 앞서 있어요.`,
      empate: (puesto: number, otros: number) => (otros === 1
        ? `{nombre}: 공동 ${lugar(puesto)}예요(상대: {rival}). 한 표면 순위가 갈려요.`
        : `{nombre}: 다른 후보 ${cuenta(otros, "개")}와 공동 ${lugar(puesto)}예요. 한 표면 순위가 갈려요.`),
      persigue: (faltan: number, puesto: number) =>
        `{nombre}: ${lugar(puesto)} {rival}까지 ${votos(faltan)} 남았어요.`,
      fila: {
        lider: (ventaja: number) => `${votos(ventaja)} 차로 선두`,
        empate: "동점: 한 표로 갈려요",
        persigue: (faltan: number, puesto: number) => `${lugar(puesto)}까지 ${votos(faltan)}`,
      },
      carrera: (faltan: number, puesto: number) =>
        `가장 치열한 승부: {persigue}, ${lugar(puesto)} {lider}까지 ${votos(faltan)} 남았어요.`,
      carreraEmpate: (puesto: number) => `공동 ${lugar(puesto)}: {a} 대 {b}. 한 표로 갈려요.`,
    },
    siguiente: {
      titulo: "계속 투표하기",
      motivos: {
        tema: "이 주제 안에서 좋아하는 후보를 골라 보세요",
        dimension: "같은 랭킹을 다른 시선으로",
        region: "같은 랭킹의 다른 지역: 거기에도 무료 표가 하나 있어요",
        tendencia: (recientes: number) => (recientes > 0
          ? `인기 급상승: 이번 주 ${votos(recientes)}`
          : "이번 주 인기 급상승"),
      },
      misVotos: "내 표 보기",
      foro: "심사위원실에서 이야기하기",
    },
    conversacion: {
      titulo: "대화",
      entrada: "이 랭킹에 대해 커뮤니티가 심사위원실에서 나누는 이야기예요.",
      vacia: "아직 이 랭킹에 대한 대화가 없어요. 첫 대화를 열어 보세요.",
      ver: "심사위원실에서 대화 보기",
      abrir: "대화 시작하기",
      sobre: "{ranking} 관련 스레드.",
      todo: "심사위원실 전체 보기",
      ligado: "새 스레드는 이 랭킹에 연결돼요.",
    },
    misVotos: {
      sancionada: "이 지갑은 여러 사람인 척해서 퇴출되었기 때문에 표가 세지지 않아요.",
      titulo: "내 표",
      descripcion: "이번 시즌 내 표가 어디에 있는지, 내 후보들의 순위가 어떤지, 지난 방문 이후 무엇이 바뀌었는지 보여 드려요.",
      entrada: "이번 시즌 내 표를 한곳에서 확인하세요. 내 후보들의 순위와 올라가기까지 남은 표 수를 볼 수 있어요.",
      enlace: "내 표",
      sinWallet: "지갑을 연결하면 내 표가 어디에 있는지 볼 수 있어요. 랭킹을 둘러볼 때는 지갑이 필요 없어요.",
      cargando: "내 표를 찾는 중…",
      sinLector: "지금은 표를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
      vacio: "이번 시즌에는 아직 투표하지 않았어요. 랭킹마다 첫 표는 무료예요.",
      irARankings: "랭킹 보기",
      resumen: (rankings: number, vigentes: number) =>
        `랭킹 ${cuenta(rankings, "개")}에 ${votos(vigentes)}를 넣었어요.`,
      temporada: (n: number) => `시즌 ${n}`,
      candidato: (puesto: number, total: number) => `${lugar(puesto)}, ${votos(total)}`,
      empatado: (puesto: number, total: number) => `공동 ${lugar(puesto)}, ${votos(total)}`,
      votar: "투표하러 가기",
      cambios: {
        titulo: (hace: string) => `지난 방문(${hace}) 이후`,
        subio: (de: number, a: number) => `{nombre}: ${lugar(de)}에서 ${lugar(a)}로 올라갔어요.`,
        bajo: (de: number, a: number) => `{nombre}: ${lugar(de)}에서 ${lugar(a)}로 내려갔어요.`,
        sumo: (n: number, puesto: number) => `{nombre}: ${votos(n)}가 늘었고 ${lugar(puesto)}를 지키고 있어요.`,
        nada: (hace: string) => `지난 방문(${hace}) 이후 내 후보들의 순위에 변화가 없어요.`,
      },
      practica: "연습 모드: 이 표는 이 브라우저에만 저장돼요.",
      soloTuya: "이 목록은 나만 볼 수 있어요. 지갑으로 로그인해서 열어 주세요.",
      soloTu:
        "여기서 이 목록은 나만 볼 수 있어요. 내 표는 XRP Ledger에 계속 공개돼 있어요. 지난 방문 이후의 변화는 이 브라우저 안에서만 비교하고 어떤 서버에도 저장하지 않아요.",
      privacidad:
        "이 페이지는 이미 공개된 정보, 즉 각 랭킹에서 내 지갑이 넣은 유효한 표를 모아 보여 줘요. "
        + "지난 방문 이후의 변화는 이 브라우저 안에서만 비교하고 어떤 서버에도 저장하지 않아요.",
    },
  },

  /** El botón Apoyar y su página (docs/APOYO.md). */
  apoyo: {
    boton: "응원하기",
    enlaceDelPie: "voteRanking 응원하기",
    pagina: {
      titulo: "voteRanking 응원하기",
      descripcion: "XRPL에서 자발적인 결제로 voteRanking을 응원할 수 있어요. 지금은 Testnet에서, 돈으로서 가치가 없는 테스트용 XRP를 써요.",
      entrada: "voteRanking은 누구나 자유롭게 쓸 수 있어요. 마음에 든다면 원하는 만큼 프로젝트를 응원할 수 있어요. 응원은 자발적이고, 표나 혜택을 사는 것이 아니에요.",
    },
    panel: {
      titulo: "나의 응원",
      elegir: "금액 고르기",
      otroMonto: "다른 금액",
      campo: (moneda: string) => `다른 금액 (${moneda})`,
      limites: (minimo: string, maximo: string) => `${minimo}부터 ${maximo}까지.`,
      apoyar: (monto: string) => `${monto} 응원하기`,
      conectar: "Xaman 연결하기",
      conectarPractica: "연습용 지갑 쓰기",
      conectando: "연결 중…",
      paraApoyar: "응원하려면 Testnet에서 Xaman 지갑을 연결하세요.",
      deTestnet: "Testnet에서는 가치가 없는 테스트용 XRP로 응원해요.",
      dePractica: "아직 Xaman과 연결되지 않아서 이번 응원은 연습이에요. 블록체인에는 아무것도 전송되지 않아요.",
      sinCuenta: "프로젝트 계정이 아직 설정되지 않아서, 지금은 블록체인으로 응원할 수 없어요.",
      sinForma: "이 네트워크에는 아직 응원할 방법이 없어요.",
      guia: "지갑이 없나요? 테스트용 지갑은 이렇게 만들어요",
    },
    problemas: {
      vacio: "금액을 입력하세요.",
      formato: "금액은 숫자로만 입력하세요. 예: 2.5",
      minimo: (minimo: string) => `응원은 ${minimo}부터 할 수 있어요.`,
      maximo: (maximo: string) => `응원은 ${maximo}까지 할 수 있어요.`,
    },
    firma: {
      preparando: "서명 요청을 준비하는 중…",
      conPractica: "연습용 지갑으로 서명하는 중…",
      enviada: "휴대폰의 Xaman으로 서명 요청을 보냈어요. 여기서 바로 열 수도 있어요.",
      abre: "Xaman을 열어 응원 내용을 확인하고 서명해 주세요.",
      abrir: "Xaman 열고 서명하기",
      qr: "서명 요청 QR 코드",
      qrPie: "컴퓨터에서는 Xaman으로 스캔하세요.",
      esperando: "서명을 기다리는 중",
      cancelada: "서명을 취소했어요. 아무것도 전송되지 않았어요.",
      fallo: "응원에 서명하지 못했어요.",
      sinFirma: "이 지갑으로는 아직 응원에 서명할 수 없어요.",
    },
    gracias: {
      titulo: "응원해 주셔서 고마워요!",
      sello: "고마워요",
      enviado: (monto: string) => `${monto} 응원이 서명되어 프로젝트 계정으로 전송됐어요.`,
      dePractica: (monto: string) => `${monto} 연습 응원이었어요. 블록체인에는 아무것도 전송되지 않았어요.`,
      ver: "Testnet에서 트랜잭션 보기",
      otraVez: "다시 응원하기",
      volver: "랭킹 보러 가기",
    },
    saber: {
      titulo: "알아 두세요",
      puntos: [
        {
          titulo: "자발적이에요",
          texto: "응원해도 어떤 랭킹에서도 표나 순위, 혜택을 받지 않아요. 응원하든 안 하든 내 표의 가치는 같아요.",
        },
        {
          titulo: "모두에게 공개돼요",
          texto: "모든 응원은 XRPL에서 프로젝트 계정으로 보내는 공개 결제예요. 누구나 볼 수 있어요.",
        },
        {
          titulo: "서명 전에 확인하세요",
          texto: "블록체인 결제는 되돌릴 수 없어요. 지갑에서 금액을 잘 확인하세요.",
        },
        {
          titulo: "지금은 테스트예요",
          texto: "지금은 Testnet이에요. 여기의 XRP는 돈으로서 가치가 없고, 누구도 실제 돈을 받지 않아요.",
        },
      ],
    },
    otras: {
      titulo: "다른 응원 방법",
      texto: "지금은 Testnet의 XRP로 응원해요. 앞으로 다른 암호화폐와 결제 수단도 추가하려고 해요.",
      sinPagar: "돈을 내지 않고도 응원할 수 있어요. 투표하고, 심사위원실에서 랭킹을 제안하고, 좋아하는 것을 공유해 보세요.",
      votar: "투표하러 가기",
      foro: "심사위원실로 가기",
    },
  },

  /** El formulario de contacto y su bandeja (docs/CONTACTO.md). */
  medicion: {
    aviso: {
      region: "측정에 대한 선택",
      titulo: "알파 버전 개선을 도와주시겠어요?",
      texto: "동의하시면 어떤 페이지를 열었는지, 언제 투표하거나 공유했는지를 셉니다. IP 주소도, 외부 서비스도 쓰지 않으며 90일 뒤에 삭제합니다.",
      si: "네, 방문을 세어 주세요",
      no: "괜찮아요",
      mas: "세는 내용",
    },
    eleccion: {
      titulo: "측정에 대한 선택",
      si: "동의하셨어요. 이 브라우저만 아는 무작위 코드로 방문을 세고 있어요.",
      no: "거절하셨어요. 이 브라우저에서는 아무것도 세지 않아요.",
      nada: "아직 선택하지 않으셨어요. 동의하실 때까지 아무것도 세지 않아요.",
      bloqueado: "브라우저가 추적하지 말라고 요청하고 있어서, 묻지도 않고 아무것도 세지 않아요.",
      activar: "방문 세기",
      retirar: "멈추고 내 데이터 삭제",
      borrando: "삭제 중…",
      borrado: "완료했어요. 세는 것을 멈추고 이 브라우저가 보낸 내용을 삭제했어요.",
      sinBorrar: "세는 것은 멈췄지만 이미 보낸 내용은 삭제하지 못했어요. 나중에 다시 시도하거나 문의하기로 연락해 주세요.",
    },
  },
  alpha: {
    titulo: "voteRanking 알파에 오신 것을 환영해요",
    descripcion: "모두에게 열리기 전에 voteRanking을 먼저 써 보시도록 초대합니다.",
    entrada: "와 주셔서 고마워요! 누구보다 먼저 voteRanking을 써 보는 몇 안 되는 팬 중 한 분이에요. 모든 것이 XRPL 테스트넷에서 돌아가요. 투표는 진짜 기록이지만 XRP는 가치가 없는 테스트용 돈이에요.",
    probarTitulo: "써 볼 것",
    probar: [
      "관심 있는 랭킹을 골라 무료 한 표를 던져 보세요. 나중에 옮길 수 있어요.",
      "지갑에 테스트용 XRP를 받아 유료 표를 더해 보세요. 한 표마다 조금씩 비싸져요.",
      "랭킹에 댓글을 남기거나 심사위원실에 주제를 열어 보세요.",
      "마음에 드는 랭킹을 누군가에게 공유해 보세요.",
    ],
    avisarTitulo: "고장 난 곳을 알려 주세요",
    avisar: "무언가 안 되거나, 헷갈리거나, 느리면 {contacto:문의하기}에서 “문제가 있어요”를 골라 보내 주세요. 화면에 접수 번호가 보여요.",
    medirTitulo: "방문을 세어도 될까요?",
    medir: "무엇이 잘되고 무엇이 아닌지 알 수 있어요. 결정은 여러분이 하고, {privacidad:개인정보 페이지}에서 언제든 바꿀 수 있어요.",
    empezar: "랭킹으로 가기",
    guia: "먼저 지갑 준비하기",
  },
  contacto: {
    pagina: {
      titulo: "문의",
      descripcion:
        "내 데이터, 콘텐츠 삭제, 취재, 사이트 문제에 대해 voteRanking 팀에 글을 남기세요. 보내면 접수 번호를 받아요.",
      entrada: "팀의 도움이 필요한 일을 위한 곳이에요. 메시지는 사람이 직접 읽어요.",
      sinWallet: "지갑도 계정도 필요 없어요.",
    },
    antes: {
      titulo: "쓰기 전에",
      foro: "아이디어, 의견, 새 랭킹 제안은 {enlace:심사위원실}에 올려 주세요.",
      seguridad: "보안 문제는 비공개로 알려 주세요: {enlace:알리는 방법}.",
    },
    formulario: {
      titulo: "메시지 쓰기",
      motivo: "무엇에 대한 문의인가요?",
      motivos: {
        privacy: "내 데이터",
        takedown: "콘텐츠 삭제",
        press: "취재와 협업",
        support: "문제가 있어요",
        other: "기타",
      },
      ayudas: {
        privacy: "voteRanking이 블록체인 밖에 보관하는 내 데이터의 열람, 정정, 삭제를 요청할 때.",
        takedown: "저작권, 상표, 사생활을 이유로 사이트에서 무언가를 내려 달라고 요청할 때.",
        press: "인터뷰, 기사, 협업을 제안할 때.",
        support: "사이트에서 제대로 안 되는 것을 알릴 때.",
        other: "다른 항목에 맞지 않는 내용일 때.",
      },
      nombre: "이름",
      correo: "이메일",
      correoAyuda: "답장할 때만 써요. 공개되지 않아요.",
      contenido: "어떤 콘텐츠인가요?",
      contenidoAyuda:
        "링크, 또는 랭킹 이름과 후보 이름을 적어 주세요. 권리자라면 어떤 작품인지 메시지에 적어 주세요.",
      mensaje: "메시지",
      faltan: (n: number) => `조금 더 자세히 적어 주세요. ${cuenta(n, "자")} 정도 더 필요해요.`,
      suficiente: "이 정도면 충분해요. 원하면 더 자세히 적어도 돼요.",
      confirmo: "제가 쓴 내용이 사실이고 실제 용건임을 확인해요.",
      trampa: "이 칸은 비워 두세요",
      guardamos:
        "도움을 드리기 위해 여기에 쓴 내용과 날짜를 보관해요. 추적기도 외부 서비스도 쓰지 않아요.",
      enviar: "메시지 보내기",
      enviando: "보내는 중",
      cerrado: "양식은 서버가 켜지면 열려요. 나중에 다시 시도해 주세요.",
      bandeja: "문의함 열기",
    },
    recibo: {
      sello: "접수됨",
      titulo: "메시지를 잘 받았어요",
      folio: "접수 번호",
      copiar: "번호 복사",
      copiado: "번호를 복사했어요",
      recibidoEl: (fecha: string) => `${fecha}에 접수했어요.`,
      guarda: "이 번호를 보관해 주세요. 다시 문의할 때 내 메시지를 찾는 데 쓰여요.",
      sigue:
        "팀의 담당자가 읽어요. voteRanking은 작은 프로젝트라서, 가능한 한 빨리 답하지만 기한을 약속하지는 못해요.",
      respuesta: (correo: string) => `답장이 필요하면 ${correo} 주소로 연락할게요.`,
      otro: "다른 메시지 쓰기",
      volver: "홈으로 돌아가기",
    },
    errores: {
      error: "메시지를 보내지 못했어요. 다시 시도해 주세요.",
      offline: "연결이 끊겼어요. 인터넷을 확인하고 다시 시도해 주세요.",
      no_server: "지금 서버가 응답하지 않아요. 잠시 후 다시 시도해 주세요.",
      bad_data: "입력한 내용을 확인해 주세요. 형식이 맞지 않는 항목이 있어요.",
      bad_origin: "메시지는 voteRanking에서만 보낼 수 있어요.",
      bridge_only: "서버가 메시지를 받지 않았어요. 몇 분 뒤에 다시 시도해 주세요.",
      bad_ticket: "양식이 만료됐어요. 새 양식으로 바꿨으니 다시 보내 주세요.",
      too_fast: "너무 빨리 보냈어요. 메시지를 확인하고 몇 초 뒤에 보내 주세요.",
      trap: "메시지를 받지 못했어요. 페이지를 새로 고치고 다시 시도해 주세요.",
      bad_reason: "무엇에 대한 문의인지 골라 주세요.",
      bad_name: "이름을 2~80자로 적어 주세요.",
      bad_email: "이메일 주소 같지 않아요. 확인해 주세요.",
      bad_content: "어떤 콘텐츠를 내려야 하는지 알려 주세요. 링크나, 랭킹과 후보 이름을 적어 주세요.",
      too_short: "조금 더 자세히 적어 주세요. 메시지에 내용이 더 필요해요.",
      too_long: "메시지가 너무 길어요. 최대 4,000자예요.",
      not_confirmed: "메시지가 사실임을 확인하는 칸에 체크해 주세요.",
      duplicate: "그 메시지는 이미 받았어요. 다시 보낼 필요가 없어요.",
      rate_limited: "하루에 보낼 수 있는 메시지 한도에 도달했어요. 내일 다시 와 주세요.",
      contact_full: "오늘은 메시지가 너무 많이 왔어요. 내일 시도해 주세요.",
      busy: "접수 번호를 드리지 못했어요. 잠시 후 다시 시도해 주세요.",
    },
    bandeja: {
      tituloDePagina: "문의함",
      titulo: "문의함",
      entrada: "문의 양식으로 들어온 메시지예요. 관리자만 볼 수 있어요.",
      soloAdmin: "이 문의함은 사이트 관리자 전용이에요.",
      filtros: { new: "새 메시지", attended: "처리됨", discarded: "버림", all: "전체" },
      estados: { new: "새 메시지", attended: "처리됨", discarded: "버림" },
      acciones: { attended: "처리됨으로 표시", discarded: "버리기", new: "새 메시지로 되돌리기" },
      vacia: "여기에는 메시지가 없어요.",
      contenido: "문의 대상 콘텐츠",
      idioma: "페이지 언어",
      responder: "이메일로 답장",
      mas: "이전 메시지 보기",
      fallo: "문의함을 불러오지 못했어요.",
    },
  },

  /** El reporte de un toque (docs/REPORTE_RAPIDO.md): el botón solo cambia de palabra. */
  reporte: {
    boton: "신고",
    enviado: "보냄",
    /** Para el lector de pantalla: qué se reporta, cuando no es un candidato con nombre. */
    esteRanking: "이 랭킹",
    /** El reporte del foro que pide un motivo, para que no se confunda con el de un toque. */
    conMotivo: "사유와 함께 신고",
    contacto: "답변이 필요하세요? {contacto:문의해 주세요}.",
  },

  /** 랭킹마다 달리는 댓글 (docs/COMENTARIOS.md). 포럼 안에 있고 똑같이 관리돼요. */
  comentarios: {
    titulo: "댓글",
    entrada: "이 랭킹에 대한 팬들의 이야기예요. 친절하게 써 주세요. 팀이 관리해요.",
    vacia: "아직 댓글이 없어요. 첫 댓글을 남겨 보세요.",
    cuenta: (n: number) => `댓글 ${numero(n)}개`,
    campo: "내 댓글",
    /** Debajo del campo. */
    ayuda: (maximo: number) => `최대 ${numero(maximo)}자. 바로 공개되고 누구나 읽을 수 있어요.`,
    quedan: (n: number) => (n < 0 ? `${numero(Math.abs(n))}자 초과` : `${numero(n)}자 남음`),
    publicar: "댓글 달기",
    publicando: "올리는 중…",
    publicado: "댓글을 올렸어요.",
    cerrados: "팀이 이 랭킹의 댓글을 잠시 닫았어요. 지금까지의 댓글은 그대로 있어요.",
    ocultos: "팀이 검토하는 동안 이 랭킹의 댓글을 숨겼어요.",
    despedida: "이 랭킹은 작별했어요. 더 이상 댓글을 받지 않아요.",
    anteriores: "이전 댓글 보기",
    cargando: "댓글을 불러오는 중…",
    compartir: "공유",
    /** Para el lector de pantalla: el botón dice "Compartir" y esto dice qué. */
    compartirQue: "이 댓글",
    enlace: "이 댓글 링크",
    moderar: "댓글 영역 전체 관리",
    /** El texto que viaja con el enlace del comentario. */
    textoCompartido: (titulo: string) => `voteRanking의 「${titulo}」에 달린 댓글.`,
    /** El encabezado de la hoja de compartir. */
    sobre: (titulo: string) => `${titulo}에 달린 댓글`,
    /** La página propia de cada comentario y su imagen de 1200 × 630. */
    pagina: {
      tituloDeRespaldo: "댓글",
      titulo: (titulo: string) => `${titulo}에 달린 댓글`,
      dijo: "팬의 댓글",
      ver: "랭킹 보고 댓글 달기",
      imagen: "공유용 이미지: {descargar:다운로드}",
      alt: (titulo: string) => `${titulo}에 달린 댓글 카드`,
      pie: "voteRanking에서 댓글 달고 투표하기",
      noExiste: "찾을 수 없어요",
    },
  },
  historico: {
    titulo: "아카이브",
    enlace: "아카이브",
    descripcion: "모든 랭킹의 시즌별 결과예요. 최종 순위, 표 수, 참여한 팬 수를 볼 수 있어요.",
    entrada: "각 랭킹의 시즌이 어떻게 끝났는지, 그리고 이미 작별한 랭킹을 볼 수 있어요.",
    vacio: {
      titulo: "아직 끝난 시즌이 없어요",
      cierra: (n: number) => `시즌 ${n} 종료: {fecha}.`,
      guarda: "그날 각 랭킹의 최종 순위와 표 수, 참여한 팬 수가 여기에 남아요.",
      votar: "그동안 {rankings:랭킹에서 투표}해 보세요. 고른 후보가 그 결과에 반영돼요.",
    },
    enCurso: (n: number, rankings: number, total: number) =>
      `시즌 ${n} 진행 중: 랭킹 ${cuenta(rankings, "개")}, 지금까지 ${votos(total)}.`,
    temporadas: "시즌",
    temporada: (n: number) => `시즌 ${n}`,
    tema: "주제",
    todosLosTemas: "모든 주제",
    filtrar: "필터 적용",
    vida: "{ranking}의 끝난 시즌 전체예요.",
    verTodo: "아카이브 전체 보기",
    cuantos: (n: number) => `최종 결과 ${cuenta(n, "개")}`,
    nada: "여기에는 끝난 시즌이 없어요.",
    primero: "1위",
    empate: "공동 1위",
    sinVotos: "이번 시즌에는 투표가 없었어요.",
    fans: (n: number) => `팬 ${cuenta(n, "명")}`,
    orden: (n: number) => `최종 순위 (${cuenta(n, "개")})`,
    tabla: (titulo: string, n: number) => `${titulo}, 시즌 ${n} 최종 순위`,
    verComoTermino: "순위 변화 보기",
    susTemporadas: "모든 시즌 보기",
    huella: "해시",
    notaHuella: "시즌이 끝나면 결과를 해시와 함께 저장해요. 체인을 읽으면 누구나 같은 해시를 계산할 수 있어요.",
    guardado: "테스트 네트워크가 초기화되기 전에 저장한 결과예요. 투표가 더 이상 체인에 없어서 해시를 체인에서 확인할 수 없어요.",
    paginas: "결과 페이지",
    siguientes: "다음",
    anteriores: "이전",
    archivados: {
      titulo: "보관된 랭킹",
      entrada: "더 이상 투표할 수 없지만, 기록은 언제나 열려 있어요.",
      ninguno: "아직 작별한 랭킹이 없어요.",
      desde: "작별한 날: {fecha}",
      lider: "역대 1위: {nombre}",
      sinVotos: "표 없이 작별했어요",
    },
    deEsteRanking: "아카이브에서 이 랭킹 보기",
    yaNoSeVota: "이 랭킹은 이미 작별해서 더 이상 투표할 수 없어요. {pasadas:시즌별 결과 보기}.",
  },

  teatro: {
    ceja: "이번 주 가장 치열한 대결",
    cejaCalma: "이번 주 대결 현황",
    cejaEjemplo: "무대를 보여 주는 예시 대결",
    notaEjemplo: "투표 수는 꾸며 낸 예시입니다. 투표가 모이면 이번 주 실제 대결이 여기에 나옵니다.",
    conSonido: "소리와 함께 보기",
    titulo: (a: string, b: string) => `${a} 대 ${b}`,
    donde: "{r}에서",
    lidera: (a: string, n: number) => `${a}, ${numero(n)}표 차로 앞서고 있어요.`,
    cambios: (n: number, d: number) => `${d === 7 ? "일주일" : `${numero(d)}일`} 동안 순위가 ${numero(n)}번 바뀌었어요.`,
    sinCambios: (d: number) => `${d === 7 ? "일주일" : `${numero(d)}일`} 동안 1위가 바뀌지 않았어요.`,
    llamado: "당신의 한 표가 승부를 가를 수 있어요.",
    calma: "조용한 한 주예요. 이번엔 축제가 없지만 당신의 한 표로 바꿀 수 있어요.",
    entreFrases: " ",
    votarPor: (x: string) => `${x}에 투표하기`,
    verRanking: "전체 랭킹 보기",
    datoDiferencia: (_n: number) => "표 차",
    datoCambios: (_n: number) => "번의 선두 교체",
    datoVotos: (d: number) => `표 (${numero(d)}일간)`,
    saltar: "건너뛰기",
    otra: "다시 보기",
    verFuncion: "공연 보기",
    fiesta: "연출 조절",
    calidades: { completa: "전체", ligera: "가볍게", quieta: "정지" },
    notas: {
      completa: "전체: 조명과 불꽃, 숨 쉬듯 잔잔한 마무리까지 공연을 모두 보여 드려요.",
      ligera: "가볍게: 시간은 절반, 불꽃은 조금만, 스포트라이트와 섬광은 없어요.",
      quieta: "정지: 움직임 없이 결과만 보여 드려요. 원하면 공연을 볼 수 있어요.",
    },
    menosMovimiento: "기기에서 동작 줄이기를 요청하고 있어요.",
    enPausa: "사이트 애니메이션이 일시 정지되어 있어요.",
    lienzo: { hoy: "오늘", hace: (d: number) => (d === 7 ? "일주일 전" : `${numero(d)}일 전`) },
  },
  /** Lo que se ve en cada dibujo propio, para quien no lo ve (lib/imagenes.ts). */
  teatroPrueba: {
    titulo: "극장 (테스트)",
    entrada: "실제 투표가 모이기 전에 볼 수 있도록 가상의 대결로 홈페이지 극장을 보여 줍니다. 이름과 표는 진짜가 아니며, 여기 버튼으로는 투표되지 않아요.",
    verComo: "보기",
    fiesta: "접전",
    calma: "조용한 한 주",
  },
  /** La página de prueba de las fiestas (/parties, components/Fiestas.tsx). */
  fiestasPrueba: {
    titulo: "파티 미리 보기",
    entrada: "사이트의 모든 파티를 제때가 오기 전에 볼 수 있는 페이지예요. 여기서는 투표되지 않고, 득표 수는 예시예요.",
    pausa: "이 브라우저에서는 애니메이션이 멈춰 있어요. 기념 파티는 정지 화면으로 보이고 나머지는 나오지 않아요. 애니메이션 버튼은 페이지 위쪽에 있어요.",
    sonido: "소리가 꺼져 있어요. 페이지 위쪽 버튼으로 켤 수 있어요.",
    voto: {
      titulo: "투표할 때",
      entrada: "페이지 전체 위에 나와요. 탭하거나 Esc 키를 누르면 끝나요.",
      nombres: {
        firma: "투표 서명",
        gratis: "무료 표 확인",
        pagado: "유료 표 확인",
        maximo: "가장 큰 유료 표",
        apoyo: "응원 고마워요",
        despedida: "주제와의 작별",
        cierre: "시즌 마감",
      },
    },
    hitos: {
      titulo: "일곱 가지 기념 파티",
      entrada: "가장 작은 것부터 가장 큰 것까지, 랭킹에 표가 많이 모였을 때 열려요.",
      nombres: {
        primeraGuirnalda: "첫 갈런드",
        redoble: "드럼 롤",
        farolesYCohetes: "등불과 폭죽",
        saleLaMarimba: "마림바 등장",
        feria: "장터",
        verbenaMayor: "큰 거리 축제",
        granPinata: "커다란 피냐타",
      },
      ver: "재생",
      detener: "정지",
      ejemplo: (n: number) => `예시: ${votos(n)}`,
      /** El rótulo pintado en el cartel, bajo el número. */
      rotulo: "표",
    },
    cuenta: {
      titulo: "카운트다운",
      entrada: "마감이 다가오면 이렇게 바뀌어요. 여기 날짜는 예시예요. 진짜 마감은 첫 페이지와 각 랭킹에 있어요.",
      lejos: "69일 전",
      semana: "마지막 일주일",
      dia: "마지막 날",
      final: "마지막 15초 보기",
    },
    teatro: {
      titulo: "극장의 피냐타",
      texto: "첫 페이지의 파티는 따로 볼 수 있어요: {teatro:극장}.",
    },
  },
  /** La página de prueba de las animaciones (/animations, lib/escenas). */
  escenasPrueba: {
    titulo: "애니메이션 (테스트)",
    entrada: "사이트의 중요한 순간을 위한 7개의 자체 장면을 축제의 색으로 그렸습니다. 후보는 예시용 나무이고 득표수는 실제가 아닙니다.",
    pausa: "이 브라우저에서는 애니메이션이 일시 정지되어 있어 각 장면은 마지막 화면을 보여 줍니다. 버튼으로 한 번 재생할 수 있습니다.",
    ver: "재생",
    verDeNuevo: "다시 보기",
    detener: "정지",
    escenas: {
      telon: { titulo: "쇼의 시작", texto: "오프닝: 조명과 깃발 장식, 로고가 기둥마다 자라고 보석이 나타나며 이름이 떨어지고 불꽃이 터집니다." },
      voto: { titulo: "투표 완료", texto: "투표지가 마름모로 접혀 후보의 기둥으로 날아가고, 기둥이 자라며 도장이 찍힙니다." },
      "voto-pagado": { titulo: "파워 투표", texto: "유료 투표일 때: 동전이 날아오고 기둥이 더 크게 자랍니다." },
      relevo: { titulo: "1위 교체", texto: "2위가 1위를 따라잡아 앞지르고, 다이아몬드가 새 1위로 옮겨 갑니다." },
      podio: { titulo: "시상대로", texto: "3위가 시상대에서 내려오고 새 후보가 종이 꽃가루와 함께 올라갑니다." },
      nuevo: { titulo: "새 후보", texto: "종이 등불이 내려와 조각으로 열리고, 득표 0인 후보 카드가 나타납니다." },
      carrera: { titulo: "이번 주의 레이스", texto: "일주일 동안의 표가 서로 앞지르는 막대로 펼쳐지고, 시상대와 투표 안내로 끝납니다." },
    },
    lienzo: {
      nuevoPrimero: "새로운 1위!",
      entraPodio: "시상대로!",
      votoListo: "투표 완료!",
      votoPagado: "파워 투표!",
      votos: "표",
      nuevoCandidato: "새 후보",
      llega: "랭킹에 등장",
      carrera: "가장 웅장한 나무",
      carreraSub: "순서는 팬이 정합니다",
      vota: "투표하기",
      lema: SITIO.lema,
    },
    nombres: {
      ceiba: "케이바",
      baobab: "바오밥",
      sequoia: "세쿼이아",
      jacaranda: "자카란다",
      "montezuma-cypress": "아우에우에테",
      oak: "참나무",
      "weeping-willow": "수양버들",
      "olive-tree": "올리브나무",
    },
  },
  dibujos: {
    "mercury-planet": "별들 사이에 떠 있는, 크레이터로 뒤덮인 회색 수성.",
    venus: "구름 띠에 감싸인 황금빛 금성.",
    earth: "초록 대륙과 구름이 있는 푸른 지구, 그리고 그 옆의 달.",
    mars: "하얀 극관과 작은 위성 두 개가 있는 붉은 화성.",
    jupiter: "주황과 크림색 줄무늬에 커다란 분홍 점이 있는 목성.",
    saturn: "고리에 둘러싸인 황금빛 토성.",
    uranus: "거의 세로로 선 가느다란 고리를 두른 청록빛 천왕성.",
    neptune: "어두운 점과 가느다란 구름이 있는 짙푸른 해왕성.",
    pluto: "하트 모양의 밝은 지대가 있는 모래색 명왕성.",
    octopus: "물방울 사이에서 여덟 개의 다리를 돌돌 만 분홍 문어.",
    "monarch-butterfly": "짙은 날개맥과 흰 점무늬 테두리가 있는 주황 날개의 제왕나비.",
    axolotl: "양옆에 깃털 같은 아가미가 달린, 웃고 있는 분홍 아홀로틀(우파루파).",
    "blue-whale": "파도 위를 헤엄치며 물줄기를 뿜는 대왕고래.",
    hummingbird: "노란 꽃으로 부리를 향한, 목이 분홍색인 초록 벌새.",
    sunflower: "노란 꽃잎에 씨앗이 가득한 갈색 중심의 해바라기.",
    dahlia: "꽃잎이 겹겹이 쌓인 분홍 달리아.",
    "lotus-flower": "물 위 잎사귀에 활짝 핀 분홍 연꽃.",
    watermelon: "씨가 박힌 수박 반 통과 그 옆의 한 조각.",
    strawberry: "연한 색 씨와 초록 잎이 달린 빨간 딸기.",
    avocado: "씨가 든 아보카도 반쪽.",
    tardigrade: "이끼 잎 위를 걷는, 짧고 뭉툭한 다리 여덟 개와 작은 발톱을 가진 통통한 연보라색 완보동물.",
    jaguar: "정글 잎사귀 사이로 정면을 바라보는, 검은 로제트 무늬와 초록 눈을 가진 황금빛 재규어의 얼굴.",
    raven: "보름달을 배경으로 나뭇가지에 앉아 부리에 잔가지를 문 큰까마귀.",
    elephant: "해 질 녘 사바나를 걸어가는 어미 코끼리와 새끼.",
    "golden-eagle": "눈 덮인 산 위에서 날개를 활짝 편 검독수리.",
    rose: "줄기와 잎, 가시가 달린 활짝 핀 붉은 장미.",
    orchid: "나뭇가지에 매달린, 분홍과 노랑 입술꽃잎을 가진 연보라색 난초.",
    poinsettia: "별 모양의 붉은 잎과 가운데 작은 노란 꽃이 있는 포인세티아.",
    mango: "붉게 물든 통망고 하나와 노랗게 깍둑썰기한 망고 하나.",
    banana: "통바나나 하나와 껍질을 반쯤 벗긴 바나나 하나.",
    pineapple: "초록 왕관을 쓴 통파인애플과 황금빛 고리 모양 조각 두 개.",
    guava: "초록색 통구아바 하나와 반으로 갈라 씨가 박힌 분홍 속살이 보이는 구아바 하나.",
    pitaya: "초록 비늘이 달린 분홍색 통피타야 하나와 반으로 갈라 검은 씨가 박힌 빨간 속살이 보이는 피타야 하나.",
    "montezuma-cypress": "달 아래 서 있는, 거대한 줄기와 빽빽한 수관을 가진 몬테수마 사이프러스.",
    sequoia: "훨씬 작은 나무들 옆에 우뚝 솟은 붉은 줄기의 세쿼이아.",
    baobab: "지는 해를 배경으로 한, 굵은 줄기와 짧은 가지의 바오바브나무.",
    jacaranda: "꽃이 만발하고 땅에 연보라 꽃잎이 떨어진 자카란다.",
    oak: "청록색 하늘을 배경으로 도토리가 달린, 수관이 넓은 참나무.",
    "weeping-willow": "달 아래 긴 가지를 물 위로 늘어뜨린 수양버들.",
    "olive-tree": "뒤틀린 줄기와 은빛 잎을 가진 오래된 올리브나무.",
    orion: "오리온자리 별자리 지도. 한쪽 어깨에 붉은 별, 한쪽 발에 푸른 별, 허리띠에 일렬로 선 세 별.",
    "big-dipper": "북두칠성 별자리 지도. 국자 모양으로 이어진 일곱 개의 별.",
    cassiopeia: "카시오페이아자리 별자리 지도. W자 모양으로 이어진 다섯 개의 밝은 별.",
    scorpius: "전갈자리 별자리 지도. 위쪽의 집게발, 심장의 커다란 붉은 별, 독침으로 말려 들어가는 긴 꼬리.",
    "southern-cross": "남십자자리 별자리 지도. 십자가 모양의 밝은 별 네 개와 더 희미한 다섯 번째 별.",
    pleiades: "플레이아데스성단. 부드러운 푸른 안개에 싸인 청백색 별들의 빽빽한 무리.",
    "milky-way": "선인장이 있는 어두운 언덕 위로 밤하늘을 가로지르는 은하수의 밝은 띠.",
    hydrogen: "빛나는 별 옆에 있는, H라고 적힌 주기율표의 수소 칸.",
    helium: "떠오르는 분홍 풍선 옆에 있는, He라고 적힌 주기율표의 헬륨 칸.",
    carbon: "연필과 세공된 다이아몬드가 함께 있는, C라고 적힌 주기율표의 탄소 칸.",
    oxygen: "불꽃과 공기 방울이 함께 있는, O라고 적힌 주기율표의 산소 칸.",
    iron: "모루와 망치, 불티가 함께 있는, Fe라고 적힌 주기율표의 철 칸.",
    gold: "빛나는 금덩이가 함께 있는, Au라고 적힌 주기율표의 금 칸.",
    silver: "오래된 손거울이 함께 있는, Ag라고 적힌 주기율표의 은 칸.",
    "mercury-element": "둥근 액체 금속 방울이 함께 있는, Hg라고 적힌 주기율표의 수은 칸.",
    silicon: "모래 더미와 칩이 함께 있는, Si라고 적힌 주기율표의 규소 칸.",
    uranium: "희미하게 초록빛으로 빛나는 돌이 함께 있는, U라고 적힌 주기율표의 우라늄 칸.",
    blue: "크림색 종이 위에 튄 선명한 파란 물감과 파란 물감을 묻힌 붓.",
    red: "크림색 종이 위에 튄 빨간 물감과 빨간 물감을 묻힌 붓.",
    green: "크림색 종이 위에 튄 초록 물감과 초록 물감을 묻힌 붓.",
    yellow: "크림색 종이 위에 튄 노란 물감과 노란 물감을 묻힌 붓.",
    purple: "크림색 종이 위에 튄 보라 물감과 보라 물감을 묻힌 붓.",
    orange: "크림색 종이 위에 튄 주황 물감과 주황 물감을 묻힌 붓.",
    "mexican-pink": "크림색 종이 위에 튄 멕시칸 핑크 물감과 멕시칸 핑크 물감을 묻힌 붓.",
    black: "크림색 종이 위에 튄 검은 물감과 검은 물감을 묻힌 붓.",
    circle: "모눈종이에 깔끔한 청록색 선으로 그리고 중심과 반지름을 표시한 원.",
    triangle: "모눈종이에 깔끔한 금색 선으로 그린 정삼각형.",
    square: "모눈종이에 깔끔한 분홍 선으로 그리고 직각을 표시한 정사각형.",
    hexagon: "벌집 한가운데 있는, 흰 테두리를 두른 금색 육각형.",
    spiral: "모눈종이에 깔끔한 연보라 선 하나로 그린 나선.",
    sphere: "모눈종이 위에 부드러운 하이라이트와 깔끔한 윤곽선, 그림자가 있는 하늘색 구.",
    fractal: "가지가 점점 더 작은 가지로 되풀이되는 고사리 모양의 초록 프랙털.",
    zero: "텅 빈 엮은 바구니 옆의 커다란 금색 0.",
    pi: "지름이 표시된 원 옆의 커다란 π.",
    "number-e": "점점 더 빠르게 솟아오르는 곡선 옆의 커다란 문자 e.",
    "golden-ratio": "정사각형들로 나뉘고 나선이 지나가는 황금 직사각형 옆의 커다란 φ.",
    seven: "구름 두 개 위에 걸친 일곱 빛깔 무지개 옆의 커다란 7.",
    infinity: "해 질 녘 지평선으로 사라지는 길 위의 커다란 ∞.",
    "imaginary-unit": "화살표가 4분의 1 바퀴 도는 평면 옆의 커다란 문자 i.",
    one: "매끄러운 돌 하나 옆의 커다란 1.",
    "rain-on-the-roof": "빗속의 작은 집과 지붕에서 피어오르는 음파.",
    "ocean-waves": "해안에서 말려 부서지는 파도와 그 옆에 그려진 음파.",
    "babys-laugh": "행복하게 눈을 감고 볼이 발그레한 채 웃는 아기와 양옆의 음파.",
    "crackling-fire": "불티가 튀어 오르는 밤의 모닥불과 양옆의 음파.",
    "birds-at-dawn": "떠오르는 해 앞 나뭇가지에서 노래하는 작은 새 두 마리와 음파.",
    silence: "해가 비치는 새벽의 잔잔한 호수와 평평한 음파 하나.",
    "wind-in-the-trees": "바람에 휘는 나무 두 그루와 잎 사이로 소용돌이치는 돌풍과 음파.",
    "distant-bells": "초록 계곡 멀리 있는 작은 종탑과 부드럽게 다가오는 음파.",
    spring: "분홍 꽃으로 뒤덮인 나무 아래 갓 피어난 꽃밭.",
    summer: "높이 뜬 눈부신 해, 빨갛고 하얀 파라솔, 모래 위의 공이 있는 해변.",
    autumn: "주황과 빨강 나무 사이, 금빛과 붉은빛 낙엽으로 덮인 오솔길.",
    winter: "창문에 따뜻한 노란 불이 켜진 작은 집이 있는 눈 내린 밤 풍경.",
    "rainy-season": "먹구름과 그치지 않는 비 아래 웅덩이가 있는 아주 푸른 들판.",
    monday: "빨간 자명종 옆의, 한 주의 첫날이 표시된 달력 한 장.",
    tuesday: "반쯤 지워진 할 일 목록 옆의, 한 주의 둘째 날이 표시된 달력 한 장.",
    wednesday: "꼭대기에 깃발이 꽂힌 언덕 옆의, 한 주의 가운데 날이 표시된 달력 한 장.",
    thursday: "김이 나는 컵과 시계 옆의, 한 주의 넷째 날이 표시된 달력 한 장.",
    friday: "알록달록한 종이 리본과 색종이 조각 옆의, 한 주의 다섯째 날이 표시된 달력 한 장.",
    saturday: "공과 자전거 옆의, 한 주의 여섯째 날이 표시된 달력 한 장.",
    sunday: "아침 식사가 차려진 식탁 옆의, 한 주의 마지막 날이 표시된 달력 한 장.",
    dragon: "달 아래 언덕 위에서 날개를 펼치고 서 있는 붉은 드래곤.",
    phoenix: "잿더미 둥지에서 솟아오르는, 불타는 날개를 활짝 편 불새.",
    kraken: "작은 범선을 둘러싸고 바다에서 솟아오른 거대한 보라색 촉수.",
    minotaur: "둥근 미궁 한가운데 있는, 사람의 몸에 황소 머리를 한 작은 형상.",
    griffin: "사자의 몸과 독수리의 머리를 가지고 날개를 치켜든 옆모습의 그리핀.",
    siren: "해 질 녘 바위에 앉은 청록색 물고기 꼬리의 세이렌과 멀리 보이는 배.",
    unicorn: "꽃이 가득한 숲속 빈터에 있는, 금빛 뿔과 연보라 갈기를 가진 하얀 유니콘.",
    "great-pyramid-of-giza": "해 질 녘의 대피라미드와 그 뒤의 작은 피라미드 두 개, 모래를 가로지르는 작은 대상 행렬.",
    "hanging-gardens-of-babylon": "계단처럼 층층이 쌓여 늘어진 덩굴과 꽃으로 덮인 돌 테라스. 꼭대기에는 야자나무, 옆에는 폭포.",
    "colossus-of-rhodes": "항구 입구에 다리를 벌리고 선 거대한 청동상과 그 아래를 지나가는 작은 배.",
    "lighthouse-of-alexandria": "꼭대기의 불이 밤바다 위로 빛줄기를 보내는 3층짜리 높은 석조 등대.",
    "temple-of-artemis": "사이프러스 두 그루 사이에 선, 줄지은 기둥과 삼각형 박공이 있는 흰 대리석 그리스 신전.",
    "statue-of-zeus": "신전 안에서 홀을 들고 왕좌에 앉은 금과 상아로 된 거대한 좌상.",
    "mausoleum-at-halicarnassus": "돌 기단과 둥근 열주, 청동 전차를 얹은 계단식 지붕을 가진 높은 무덤.",
    mole: "참깨를 뿌린 진한 몰레와 붉은 쌀밥 접시를 위에서 본 모습.",
    "tacos-al-pastor": "파인애플, 양파, 고수를 올린 타코스 알 파스토르 세 개와 반으로 자른 라임을 위에서 본 모습.",
    pozole: "호미니, 양상추, 래디시, 오레가노를 넣은 붉은 포솔레 토기 그릇을 위에서 본 모습.",
    "chiles-en-nogada": "하얀 호두 소스를 덮고 붉은 석류알과 파슬리를 올린 초록 고추를 위에서 본 모습.",
    tamales: "옥수수 껍질 위에 펼친, 붉고 초록빛 속을 채운 타말레스 세 개를 위에서 본 모습.",
    paella: "새우, 홍합, 완두콩, 레몬을 올린 넓은 팬의 파에야를 위에서 본 모습.",
    ramen: "면, 반으로 자른 달걀, 차슈, 쪽파, 김을 올린 라멘 한 그릇과 젓가락을 위에서 본 모습.",
    "neapolitan-pizza": "체크무늬 천 위의, 부풀고 그을린 가장자리에 토마토, 모차렐라, 바질을 올린 나폴리 피자를 위에서 본 모습.",
    ceviche: "흰살생선, 적양파, 토마토, 고수를 넣은 세비체 접시와 반으로 자른 라임을 위에서 본 모습.",
    couscous: "당근, 애호박, 병아리콩을 별 모양으로 올린 커다란 토기 접시의 쿠스쿠스를 위에서 본 모습.",
    flan: "옆면을 따라 캐러멜이 접시로 흘러내리는 황금빛 플란.",
    churros: "김이 나는 핫초코 한 잔 옆 접시에 담긴, 설탕을 뿌린 추로스.",
    "rice-pudding": "시나몬 스틱과 건포도를 곁들이고 시나몬 가루를 뿌린 라이스 푸딩 한 그릇.",
    "tres-leches-cake": "우유가 살짝 고인 접시 위, 휘핑크림과 딸기를 올린 촉촉한 트레스 레체스 케이크 한 조각.",
    baklava: "초록 피스타치오를 올린 마름모꼴의 황금빛 겹겹이 바클라바 조각들.",
    tiramisu: "코코아 가루를 뿌린 커피와 크림 층의 네모난 티라미수 한 조각과 숟가락.",
    "ice-cream": "웨하스와 체리를 곁들인 유리컵 속 분홍, 민트, 초콜릿 아이스크림 세 스쿱.",
    c: "위쪽에 깔끔한 계단이 새겨진, 반쯤 깎은 화강암 덩어리 위에 놓인 강철 끌.",
    "c-plus-plus": "시대가 다른 탑들이 있고, 한 탑에는 비계가 세워져 있으며 크레인이 아직 공사 중인 고딕 대성당.",
    lisp: "가장 큰 것부터 가장 작은 것까지 일렬로 선 마트료시카 인형 다섯 개.",
    fortran: "자와 등압선과 전선이 그려진 일기도 옆에 놓인 천공 카드 더미.",
    cobol: "사무용 도장과 인주 옆 책상 위에 펼쳐진 오래된 장부.",
    assembly: "핀셋이 작은 칩을 놓는 모습을 돋보기로 본 회로 기판.",
    ed: "물음표와 커서만 보이는 거의 빈 터미널 창.",
    cvs: "누렇게 바랜 카드로 가득 찬 서랍 하나가 열려 있는 오래된 나무 카드 목록함.",
    "final-final-v2-folder": "거의 똑같아 보이는 폴더들로 빼곡한 컴퓨터 화면.",
    tabs: "단계마다 화살표 하나로 들여쓰기가 표시된 색색의 코드 블록 줄.",
    "two-spaces": "단계마다 작은 점 두 개로 짧게 들여쓴 색색의 코드 블록 줄.",
    "four-spaces": "단계마다 작은 점 네 개로 중간만큼 들여쓴 색색의 코드 블록 줄.",
    "eight-spaces": "단계마다 작은 점 여덟 개로 아주 넓게 들여쓴 색색의 코드 블록 줄.",
    "off-by-one": "손가락 여섯 개인 손을 들고 수를 세는 작은 초록 괴물과 그 위의 공 여섯 개가 담긴 다섯 칸, 마지막 공은 굴러 나간다.",
    "null-pointer": "바닥에 난 텅 빈 검은 구멍을 가리키는, 창백하고 거의 투명한 작은 괴물.",
    "race-condition": "같은 좁은 문간에 나란히 끼어 버린 똑같은 작은 괴물 두 마리.",
    "memory-leak": "구멍 난 양동이 모양으로 웅덩이에 물을 뚝뚝 흘리는 작은 괴물.",
    heisenbug: "돋보기 아래에서 여러 희미한 분신으로 흐려지는 흐릿한 작은 괴물.",
    "time-zones": "서로 다른 시각을 가리키는 시계 다섯 개를 짊어지고, 반은 낮 하늘, 반은 밤하늘 아래 있는 작은 주황 괴물.",
    "works-on-my-machine": "초록 체크 표시가 뜬 컴퓨터 한 대를 끌어안고 웃는 작은 분홍 괴물.",
    "buffer-overflow": "너무 작은 유리잔에서 넘쳐흐르는 커다란 라임색 작은 괴물.",
    "rubber-duck": "책상 위 노란 고무 오리에게 설명하며 화면을 가리키는 사람.",
    "print-everywhere": "빵 부스러기처럼 작고 밝은 메시지들이 구불구불 가로지르는 어두운 코드 화면.",
    debugger: "손전등으로 일시 정지된 프로그램을 비추는 사람과 한 블록에 숨은 작은 벌레.",
    "sleep-on-it": "꺼진 컴퓨터 옆에서 밤에 잠든 사람과 머리 위에서 빛나는 전구.",
    "read-the-code": "김이 나는 머그잔을 옆에 두고 인쇄된 코드를 차분히 읽는 백발의 사람.",
    "ask-a-colleague": "같은 화면을 보는 두 사람의 뒷모습, 한 사람이 강조된 줄을 가리킨다.",
    "rewrite-everything": "구겨진 종이가 넘쳐나는 휴지통 옆, 책상 위의 거대한 백지.",
    coffee: "키보드 옆 받침 접시 위의 김이 나는 커피 한 잔.",
    tea: "티백 끈과 꼬리표, 레몬 조각이 든 차 한 잔과 그 옆의 키보드.",
    mate: "금속 빨대를 꽂은 마테 그릇과 키 큰 보온병, 그 옆의 키보드.",
    water: "키보드 옆의 투명한 물 한 잔.",
    horchata: "얼음, 시나몬 가루, 시나몬 스틱을 넣은 키 큰 오르차타 한 잔과 그 옆의 키보드.",
    "hot-chocolate": "키보드 옆에서 김을 내는, 거품이 두툼한 핫초코가 담긴 빨간 머그잔.",
    "energy-drink": "밤의 책상 위 화면 불빛에 비친, 상표 없는 무지의 따진 캔과 그 옆의 키보드.",
    abacus: "다섯 개의 막대에 색색의 알이 꿰인 판화풍의 나무 주판.",
    "jacquard-loom": "지그재그로 이어진 천공 카드 사슬과 무늬 있는 천이 나오는 판화풍의 직기.",
    "analytical-engine": "놋쇠 톱니바퀴가 기둥처럼 쌓인 판화풍의 기계.",
    "turing-machine": "점이 찍힌 칸이 끝없이 이어진 테이프와 한 칸을 읽는 빨간 헤드를 그린 판화풍 그림.",
    eniac: "빛나는 진공관, 손잡이, 늘어진 케이블로 가득한 패널들이 늘어선 판화풍의 방.",
    transistor: "다리 세 개가 달린 작은 트랜지스터를 판화풍으로 그린 클로즈업.",
    "slide-rule": "가운데 슬라이드를 빼내고 빨간 선이 있는 유리 커서가 달린 판화풍의 계산자.",
    "euclids-algorithm": "긴 막대와 짧은 막대 두 개. 긴 막대를 거듭 잘라 내어 마침내 둘의 길이가 같아진다.",
    "sieve-of-eratosthenes": "대부분 지워지고 소수 칸만 색색으로 빛나는 격자.",
    "binary-search": "정렬된 점의 줄이 거듭 반으로 나뉘어 마침내 빛나는 점 하나만 남는다.",
    quicksort: "금색 피벗을 기준으로 나뉜 높이가 다른 막대들. 왼쪽에는 짧은 파란 막대, 오른쪽에는 긴 분홍 막대.",
    "dijkstras-algorithm": "점과 길로 된 지도에서 초록에서 분홍까지의 최단 경로가 금빛으로 빛난다.",
    "fast-fourier-transform": "복잡한 흰 파동이 단순한 색색의 파동 세 개로 나뉜다.",
    "gradient-descent": "금색 공이 비탈을 한 걸음씩 굴러 골짜기 바닥으로 내려간다.",
    array: "나란히 놓인 색색의 상자 줄, 각 상자의 위치가 아래에 표시되어 있다.",
    "linked-list": "화살표로 이어진 따로 떨어진 색색의 상자들. 각각 다음 상자를 가리키고 마지막 상자는 아무것도 가리키지 않는다.",
    "hash-table": "열쇠가 톱니바퀴 달린 깔때기를 지나 한 열의 불 켜진 칸 하나로 곧장 떨어진다.",
    "binary-tree": "각 상자가 두 갈래로 갈라지는 상자 나무.",
    graph: "사방으로 선이 이어진 색색의 점들.",
    stack: "쌓아 올린 색색의 상자와, 맨 위로만 넣고 뺀다는 것을 보여 주는 화살표.",
    heap: "채움 막대로 값을 보여 주는 상자 나무, 가장 꽉 찬 상자가 맨 위에 있다.",
    "legacy-code": "먹구름 아래 말풍선 속, 거미줄로 뒤덮인 먼지투성이 낡은 상자.",
    "deploy-on-friday": "먹구름 아래 말풍선 속, 다섯째 날에 가위표를 친 달력과 이륙하는 로켓.",
    "small-change": "먹구름 아래 말풍선 속, 작은 도미노 하나가 점점 커지는 도미노 줄을 쓰러뜨리기 시작한다.",
    "got-five-minutes": "먹구름 아래 말풍선 속, 가는 한 조각이 표시되고 여분의 나선이 여러 바퀴 감긴 시계.",
    "it-works-dont-touch-it": "먹구름 아래 말풍선 속, 위태롭게 균형 잡힌 돌탑과 손대지 말라는 손바닥 표지.",
    "we-will-migrate": "먹구름 아래 말풍선 속, 이삿짐 상자 더미와 새집을 향한 화살표.",
    "hash-function": "긴 색색의 텍스트 줄이 깔때기로 쏟아져 들어가 작은 금빛 지문이 되어 나온다.",
    "digital-signature": "한 열쇠로 붉은 밀랍 봉인을 하고 다른 열쇠로 초록 체크 표시를 받아 확인되는 메시지.",
    "merkle-tree": "아래의 작은 상자 여덟 개가 둘씩 층층이 합쳐져 맨 위의 빛나는 루트 상자 하나가 된다.",
    "elliptic-curve": "격자 위의 매끄러운 곡선, 분홍 점 두 개를 지나는 직선이 세 번째 금색 점을 찾는다.",
    "zero-knowledge-proof": "안쪽에 비밀 문이 있는 고리 모양 동굴, 지켜보는 사람이 요청한 쪽으로 한 사람이 나온다.",
    multisignature: "색색의 자물쇠 세 개와 짝이 맞는 열쇠 세 개가 달린 무거운 나무 문.",
    "public-key-cryptography": "열린 자물쇠는 다른 사람에게 건너가고, 그 열쇠는 집 금고에 그대로 남는다.",
    "proof-of-work": "퍼즐 조각 네 무리. 가장 먼저 완성한 무리가 금색 블록을 제안한다.",
    "proof-of-stake": "금색 블록 아래에서 노드 네 개가 유리 항아리에 동전을 넣는다.",
    "validator-list-consensus": "체크된 목록을 든 노드 네 개가 가운데의 금색 체크 표시 하나에 모두 동의한다.",
    "byzantine-fault-tolerance": "성곽 도시를 둘러싼 색색의 천막들이 서로 전갈을 보낸다. 회색 둘은 거짓말을 하지만 나머지는 여전히 합의한다.",
    "proof-of-authority": "이름표를 단 세 사람이 일렬로 서서 펜 하나를 넘기며 차례로 서명한다.",
    "directed-acyclic-graph": "늘 앞으로만 나아가고 결코 되돌아가지 않는 화살표로 이어진 점들의 그물.",
    hodl: "벽돌 벽 위, 동전을 꽉 움켜쥔 두 손 모양의 네온사인.",
    gm: "벽돌 벽 위, 떠오르는 해와 김이 나는 컵 모양의 네온사인.",
    wagmi: "벽돌 벽 위, 손을 맞잡은 다섯 사람 모양의 네온사인.",
    "not-your-keys": "벽돌 벽 위, 동전과 이어진 열쇠 모양의 네온사인.",
    wen: "벽돌 벽 위, 모래시계와 커다란 물음표 모양의 네온사인.",
    "few-understand": "벽돌 벽 위, 불 꺼진 어두운 수많은 형상 사이에서 홀로 빛나는 네온 형상 하나.",
    "to-the-moon": "벽돌 벽 위, 달을 향해 날아가는 로켓 모양의 네온사인.",
    "lost-recovery-phrase": "활짝 열린 서랍장을 뒤지는 사람과 바닥 여기저기 흩어진 종이.",
    "wrong-address": "초록 우체통을 지나쳐 엉뚱한 빨간 우체통으로 곧장 날아가는 소포.",
    "forgotten-destination-tag": "똑같은 문이 잔뜩 있는 건물 앞, 라벨이 비어 있는 소포.",
    "fake-site-signature": "똑같은 문 두 개, 두 번째 문 뒤에서 가면이 빼꼼 내다본다.",
    "paying-more-in-fees": "아주 작은 동전 하나만 싣고 가는 거대한 트럭.",
    "key-in-a-screenshot": "일상 사진이 가득한 휴대폰 갤러리, 빨간 테두리의 사진 한 장에 열쇠가 보인다.",
  },
};
