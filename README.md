# Portal Goberna

Un solo enlace para Talleres, Canchas, Asistente virtual, Centro de comando y Control presupuestal.

## Uso en esta PC

1. Ejecuta `arrancar_servidor.bat`. La primera vez instala lo necesario y muestra tu usuario y contraseña: anótalos.
2. Se abre `http://localhost:5200`.

| Archivo | Para qué sirve |
|---|---|
| `arrancar_servidor.bat` | Abre el portal en esta PC |
| `crear_link_temporal.bat` | Crea un enlace público temporal mientras la ventana siga abierta |

## Direcciones

| Dirección | Acceso |
|---|---|
| `/talleres/` | Público. Su administrador (`/talleres/admin`) pide sesión |
| `/canchas/` | Público. Su administrador (`/canchas/admin.html`) pide sesión |
| `/chatbot/` | Público |
| `/dashboard-chat/` | Con sesión |
| `/dashboard/` | Con sesión |

La clave del portal es la única: ningún sistema pide otra. Cerrar sesión en uno la cierra en todos.

## Cómo está armado

- `backend/`: portal, login y reparto de visitas. El catálogo de sistemas está en `backend/sistemas.config.js`.
- `frontend/`: páginas del portal.
- `apps/`: el código y los datos de cada sistema. No depende de ninguna otra carpeta: los cambios se hacen aquí.
- `npm test`: pruebas de acceso y seguridad.

## Publicar en un servidor

Necesita Node.js 20 o superior y **disco permanente** (VPS, o Render/Railway con disco). No funciona en Vercel: los sistemas guardan datos en archivos.

1. Copia la carpeta sin los `node_modules`. Los `.env` y las carpetas de datos no van a Git: súbelos aparte.
2. `npm run instalar` y luego `npm start`. Usa la variable `PORT` si el servidor la define.
3. Pon HTTPS delante. Si lo da un proxy en otra máquina (Render, Railway), define `PORTAL_TRUST_PROXY=1`.
4. Haz copias de seguridad de las carpetas `data` de `apps/`.

## Datos del Dashboard (Control presupuestal)

Salen **solo de Google Sheets** y se guardan únicamente en memoria:

- Personal: pestaña `Padron_Personal_y_Locadores`. Historial: pestaña `Historial`.
- Todo lo demás: pestañas `Completo_*`. Para cambiar un dato, se edita ahí.
- Los cambios hechos en la hoja aparecen en unos 10 minutos (personal: 1 minuto).
- Requiere publicar `PEGAR_EN_GOOGLE.gs` en el Apps Script y tener la misma clave en `GOOGLE_HOJA_CLAVE` (`apps/dashboard/backend/.env`).
- Si Google falla, se usa lo último leído de la hoja; si nunca se pudo leer, la pantalla muestra el error.

Los archivos de `apps/dashboard/backend/data` ya no se usan, salvo `users.json`.

## La copia de GitHub

El repositorio lleva el código, pero no las claves ni los datos. Para que funcione igual en otra computadora, copia aparte:

- Todos los archivos `.env`.
- `apps/talleres/backend/data/`, `apps/canchas/backend/src/data/`, `apps/dashboard-chat/backend/data/` y `apps/dashboard/backend/data/users.json`.

Además, cambia `PON_EL_ID_DE_TU_SCRIPT` por el ID de tu Apps Script en `apps/talleres/frontend/admin.js`, `apps/talleres/frontend/common.js`, `apps/dashboard-chat/frontend/js/globals.js` y `apps/dashboard-chat/frontend/settings.html`.

`scripts/limpiar-github.js` tapa esos valores al subir, usando la lista `.no-subir.json` (solo está en la PC original). Para subir cambios desde otra copia hay que configurar antes ese filtro.
