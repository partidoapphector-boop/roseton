# Rosetón

Juego de preguntas para jugar en familia. La tele o el ordenador es el tablero y cada móvil es un mando.

**Para jugar:** abre https://partidoapphector-boop.github.io/roseton/ en la pantalla grande y escanea el código con los móviles. No hace falta instalar nada ni crear cuentas.

## Cómo se juega

- Se tira el dado, se elige sentido y casilla, y se responde una pregunta del color en el que se cae. Hay 60 segundos.
- Si aciertas, vuelves a tirar. Si aciertas en un medallón, te llevas el quesito de ese color.
- Las casillas blancas dan otra tirada. En el centro eliges color.
- Con todos los quesitos hay que volver al centro y acertar la pregunta final, de un color que elige el rival siguiente.
- Cada jugador escoge preguntas de niños o de adultos, y pueden mezclarse en la misma partida.

En la pantalla: espacio tira el dado, los números eligen casilla, A, B, C y D responden, P pausa y F pone pantalla completa.

## Añadir o cambiar preguntas

Están en `preguntas/`, un archivo por color y nivel. Cada línea es una pregunta con la respuesta buena la primera:

    ¿Pregunta?|Respuesta buena|Mala|Mala|Mala

## Cómo está hecho

HTML, CSS y JavaScript sin compilar. `js/juego.js` son las reglas, `js/tablero.js` el tablero, `js/pantalla.js` la pantalla grande, `js/mando.js` el móvil y `js/red.js` la conexión, que va cifrada con el código de la sala por varios servidores públicos a la vez. Las reglas se prueban con `node tests/reglas.mjs`.

Tipografías Grenze Gotisch y Alegreya Sans (licencia OFL). Bibliotecas incluidas: noble-curves, PeerJS y qrcode-generator (licencia MIT).
