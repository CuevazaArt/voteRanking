// A janela para escolher a wallet e o que se diz ao assinar com uma que não é a Xaman
// (docs/OTHER_WALLETS.md). Mesma forma que es.ts.
import type { TextosDeWallets } from "./es.ts";

export const WALLETS_PT: TextosDeWallets = {
  ventana: {
    titulo: "Conecte sua wallet",
    que: "Escolha a que você já usa. Conectar é grátis, e suas chaves nunca saem da sua wallet.",
    celular: "No seu celular",
    computadora: "No seu computador",
    xaman: { aqui: "Abre neste telefone.", codigo: "Você escaneia um código com o telefone." },
    extension: "Você assina aqui mesmo, no navegador.",
    lista: "Instalada",
    conseguir: (w) => `Obter ${w}`,
    recarga: "Já instalou? {recargar:Recarregue a página}",
    soloComputadora: (w) => `${w} funciona aqui pelo computador, com a extensão do navegador.`,
    prueba: "Tudo acontece na rede de teste da XRPL, com dinheiro de teste.",
    cerrar: "Fechar",
    cancelar: "Cancelar",
  },
  otras: "Usar outra wallet",
  conectar: {
    titulo: (w) => `Continue na ${w}`,
    preparando: "Um momento…",
    cuenta: (w) => `Passo 1 de 2: ${w} pergunta se você quer compartilhar sua conta com o voteRanking.`,
    firma: "Passo 2 de 2: assine para entrar. É grátis e nada é enviado à rede.",
    abriendo: "Pronto. Abrindo sua conta…",
    noSale: (w) => `Não está vendo a janela? Clique no ícone da ${w} no navegador.`,
  },
  voto: {
    preparando: "Preparando seu voto",
    teToca: (w) => `Sua vez: assine na ${w}`,
    que: (w) => `${w} abriu uma janela com seu voto. Confira se diz Testnet e assine. Nós enviamos para a XRPL.`,
    cancelar: "Cancelar este voto",
  },
  errores: {
    no_esta: (w) => `Não encontramos ${w} neste navegador. Instale e recarregue a página.`,
    bloqueada: (w) => `${w} está bloqueada. Abra com sua senha e tente de novo.`,
    otra_red: (w) => `${w} está em outra rede. Mude para XRPL Testnet e tente de novo.`,
    sin_permiso: (w) => `${w} não está mais conectada a este site. Saia da sua conta aqui e conecte de novo.`,
    espera: (w) => `${w} parou de receber pedidos por um momento. Espere um pouco e tente de novo.`,
    sin_cuenta: (w) => `${w} não compartilhou nenhuma conta.`,
    falla: (w) => `${w} não conseguiu assinar. Nada foi enviado. Tente de novo.`,
    tarda: (w) => `${w} não respondeu a tempo. Nada foi conectado. Tente de novo.`,
    sin_mandar: "Você assinou, mas não conseguimos confirmar que seu voto saiu. Veja seus votos em alguns minutos antes de votar de novo.",
    vote_changed: (w) => `O que ${w} assinou não é o voto que pedimos, então não o enviamos. Você não pagou nada.`,
    bad_vote_signature: "Essa assinatura não é da conta que você conectou aqui, então não enviamos o voto. Você não pagou nada.",
    vote_stale: "Sua wallet fez outro pagamento nesse meio-tempo e este voto não pode mais entrar. Você não pagou nada. Vote de novo.",
    vote_expired: "O tempo para assinar acabou. Você não pagou nada. Tente de novo.",
    no_test_xrp: "Falta XRP de teste na sua wallet, então nada foi enviado. É grátis: o guia mostra como pedir.",
    wallets_off: "Ainda não abrimos esta wallet para a sua conta. Enquanto isso, você pode votar com a Xaman.",
  },
};
