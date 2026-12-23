# IA local del chatbot

Cuando el chatbot no entiende, ofrece el botón "Preguntar a la IA". Ella contesta con la información municipal. Funciona dentro de esta PC: es gratis y las preguntas no salen a internet.

## Usarla
1. `instalar_ia.bat`: baja lo que falte. Si la carpeta ya vino completa, no descarga de nuevo.
2. `probar_ia.bat`: conversa con ella en la consola y muestra qué textos usó.
3. Enciende el portal como siempre: el chatbot la detecta solo.

## Enseñarle
Abre `conocimiento/informacion-extra.md` y agrega temas:

    ## Título del tema
    Explicación con tus palabras.

Se aplica al guardar. También usa los textos del chatbot (`Palabras clave.js` y `Muestra opciones.js`). El modelo no se modifica: lee esos textos en cada pregunta, así que corregir un dato es corregir el archivo.

## Llevarla a otra PC
1. Apaga el portal.
2. Copia **toda la carpeta del proyecto**, incluida `ia` con `motor` y `modelos`. Usa un disco o USB: GitHub no guarda esas dos carpetas por su tamaño.
3. En la otra PC (Windows de 64 bits) instala Node.js y ejecuta `arrancar_servidor.bat`.

Si copias el proyecto desde GitHub, ejecuta `instalar_ia.bat` en la otra PC para bajarlas.

Para respaldar solo lo enseñado basta con `conocimiento` y `config.json`.

## Ajustes (`config.json`, se aplican al reiniciar)
- `activa`: `false` la apaga y el chatbot queda como antes.
- `modelo`: otro modelo de https://ollama.com/library. Después ejecuta `instalar_ia.bat`.
- `esperaMaxSegundos`: pasado ese tiempo, el chat deriva a la central. En una PC sin tarjeta gráfica tarda unos 25 a 45 segundos.
- `minutosEnMemoria`: cuánto queda cargada sin uso.

## Seguridad
- Si la respuesta trae un número o enlace que no está en la información, se descarta.
- Se ocultan DNI, teléfonos y correos antes de preguntarle.
- Puede equivocarse: por eso cada respuesta avisa que se confirme en la central.
