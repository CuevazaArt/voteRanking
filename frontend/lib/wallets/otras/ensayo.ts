// Cómo se verá el sitio el día que se abran las wallets: lo mismo que va a contestar el servidor con
// VR_WALLETS_ABIERTAS=xyra,joey,crossmark,metamask,ghostsig:paused. Solo lo ve quien abre el sitio con
// `?wallets=fans` mientras dura la prueba; lo que se puede conectar lo sigue decidiendo el servidor.
export const ENSAYO = { open: ["xyra", "joey", "crossmark", "metamask"], paused: ["ghostsig"], trial: false };
