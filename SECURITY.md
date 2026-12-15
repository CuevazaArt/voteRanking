# Seguridad

voteRanking es un prototipo experimental que hoy solo funciona en la **Testnet de XRPL**: no mueve dinero real. Aun así, si encuentras un fallo de seguridad queremos saberlo antes de que se haga público.

## Cómo avisar de un fallo

1. Entra a la pestaña **Security** de este repositorio y pulsa **Report a vulnerability**. El aviso llega en privado a quien mantiene el proyecto.
2. Cuenta qué encontraste, cómo se reproduce y qué podría hacer alguien con ello.

Por favor **no abras un issue público ni un pull request con los detalles**: quedarían a la vista de todos antes de poder corregirlos. Si el botón no aparece, abre un issue que diga solo que quieres reportar un fallo de seguridad, sin detalles, y te contactamos.

## Qué nos interesa

- Formas de entrar al foro como otra wallet, o de actuar como moderador o admin sin serlo.
- Formas de alterar votos, rankings o la huella de una ronda.
- Código o HTML que se ejecute en el navegador de otra persona (XSS) y similares.
- Secretos o datos personales a la vista en el repositorio, su historial o los servicios públicos.

## Qué esperar

Es un proyecto pequeño y en etapa temprana: respondemos en cuanto podemos, sin plazos garantizados ni recompensas por ahora. Damos crédito a quien reporta, si así lo quiere.

## Para quien desarrolla

- Los secretos viven fuera del repositorio: ver [docs/SECRETOS.md](docs/SECRETOS.md).
- Nunca se suben archivos `.env` ni llaves; el `.gitignore` de la raíz los frena.
- Los cambios entran por pull request, con las pruebas automáticas en verde.
