// 設定とホーム画面のアイコン (docs/EN_EL_CELULAR.md)、日本語。下書き: es.ts と同じ形。
import type { AJUSTES_ES } from "./es.ts";

export const AJUSTES_JA: typeof AJUSTES_ES = {
  abrir: "設定",
  titulo: "設定",
  icono: {
    titulo: "voteRanking をホーム画面に",
    que: "アイコンをアプリの隣に置いて、ワンタップで開けます。同じサイトが専用のウィンドウで開きます。",
    boton: "アイコンを置く",
    puesta: "できました。ホーム画面で voteRanking のアイコンを探してください。",
    cancelada: "大丈夫です。いつでもここからできます。",
    yaPuesta: "すでにアイコンから voteRanking を使っています。",
    iphone: {
      titulo: "iPhone と iPad では 2 ステップです",
      compartir: "「共有」をタップします。Safari では「…」メニューの中にあることがあります。",
      agregar: "「ホーム画面に追加」を選びます。",
      nota: "アイコンからは voteRanking が専用のウィンドウで開きます。最初の一度だけ、そこでウォレットをもう一度つないでください。",
    },
    menu: "ブラウザのメニューを開き、「ホーム画面に追加」または「アプリをインストール」を選んでください。",
    otroAparato: "これはスマートフォン向けです。スマートフォンで voteRanking を開き、歯車をタップしてください。",
  },
  sonido: "お祭りの音楽と効果音です。",
  volumen: { titulo: "小さい音量", que: "音楽もお祭りもタップ音も、小さめに鳴ります。" },
  toques: { titulo: "タップ音", que: "ボタンやリンクに触れると、マリンバの音が短く鳴ります。", primero: "先にサウンドをオンにしてください。" },
  letrero: {
    nombre: "劇場の音", espera: "タップで音が出ます", suena: "音楽が流れています", bajar: "小さく", apagar: "オフ",
    bajo: "音を小さくしました。設定で変えられます。",
    apagado: "音をオフにしました。スピーカーのボタンでオンにできます。",
  },
  animaciones: "動くものすべてです。オフにすると、サイトは動かなくなります。",
  cuenta: {
    titulo: "アカウント",
    que: "ニックネーム、写真、プライバシー、ウォレット。",
    abrir: "アカウントを開く",
  },
  guardar: {
    boton: "保存して閉じる",
    nota: "選んだ内容はこの端末に保存されます。",
    dicho: "設定を保存しました。",
  },
  invitacion: {
    titulo: "voteRanking をホーム画面に置きますか？",
    que: "次はワンタップで投票に戻れます。上の歯車の「設定」からもできます。",
    no: "今はしない",
  },
};
