# Guía de Estilos y Sistema de Diseño (SGTI Municipal)

Este documento contiene la extracción completa y el análisis exhaustivo del sistema de diseño, paleta de colores, tipografías, escala de tamaños y componentes visuales extraídos directamente de la aplicación **SGTI Municipal** (`https://vkfgwf1j-3005.brs.devtunnels.ms/`).

---

## 1. Identidad Visual y Atmósfera General
* **Estilo / Tendencia:** Dark Mode institucional moderno / High-tech gubernamental (*Goberna-Tech*).
* **Fondo predominante:** Azul noche profundo (*Deep Navy*).
* **Color de acento:** Ámbar cálido / Dorado brillante para CTAs, puntos de foco y estados activos.
* **Textos:** Blanco de alto contraste para titulares y gris azulado suave para textos secundarios y párrafos.
* **Bordes y separadores:** Líneas ultra finas con transparencia al 20%.

---

## 2. Variables CSS Nativas (`:root`)

Para incorporar inmediatamente la identidad a cualquier archivo CSS del proyecto:

```css
:root {
  /* Paleta cromática */
  --tinta: #04213c;       /* Fondo principal (Azul Noche Oscuro) */
  --tinta-2: #072e51;     /* Fondo de tarjetas / superficies secundarias */
  --panel: #072e51;       /* Fondo de marcos y paneles de contenido */
  --linea: #b4c2d133;     /* Bordes y divisores (rgba(180, 194, 209, 0.2)) */
  --texto: #ffffff;       /* Texto principal blanco */
  --suave: #b4c2d1;       /* Texto secundario / muted (Gris azulado suave) */
  --verde: #f5af31;       /* Color acento primario (Ámbar / Dorado vibrante) */
  --ambar: #f5af31;       /* Color acento de énfasis / alertas */
  --rojo: #f5af31;

  /* Tipografías */
  --f-display: "Barlow Condensed", "Arial Narrow", sans-serif;
  --f-texto: "IBM Plex Sans", system-ui, sans-serif;
  --f-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* Esquema */
  color-scheme: dark;
}
```

---

## 3. Paleta de Colores Detallada

| Token CSS | Hex / Valor | RGB / Canal | Función y Uso en la UI |
| :--- | :--- | :--- | :--- |
| `--tinta` | `#04213c` | `rgb(4, 33, 60)` | Fondo general del `body`, cabecera con backdrop-blur y color de contraste para textos en botones primarios. |
| `--tinta-2` | `#072e51` | `rgb(7, 46, 81)` | Fondo de tarjetas individuales, perfiles de personas y elementos flotantes. |
| `--panel` | `#072e51` | `rgb(7, 46, 81)` | Fondo contenedor de capturas de pantalla, marcos y paneles interactivos. |
| `--linea` | `#b4c2d133` | `rgba(180, 194, 209, 0.2)` | Bordes sutiles de 1px en cabecera, tarjetas, divisores de secciones y botones. |
| `--texto` | `#ffffff` | `rgb(255, 255, 255)` | Titulares h1, h2, h3, enlaces activos, palabras en negrita (`<b>`). |
| `--suave` | `#b4c2d1` | `rgb(180, 194, 209)` | Descripciones, texto de navegación, viñetas, captions de imágenes y pie de página. |
| `--ambar` / `--verde` | `#f5af31` | `rgb(245, 175, 49)` | Botón principal de acción (CTA), badges/etiquetas monospaciadas, viñetas decorativas, foco visible. |
| Sombra profunda | `#000000b3` | `rgba(0, 0, 0, 0.7)` | Sombras proyectadas en tarjetas (`box-shadow: 0 30px 80px -30px #000000b3`). |

---

## 4. Tipografía y Fuentes

El sitio web utiliza **tres familias tipográficas** de Google Fonts para propósitos claramente diferenciados:

### A. Display / Titulares (`--f-display`): **Barlow Condensed**
* **Pesos utilizados:** 500 (Medium), 600 (SemiBold), 700 (Bold).
* **Características:** Condensada, geométrica, de gran impacto visual.
* **Transformación habitual:** `text-transform: uppercase`.
* **Interlineado:** Ultra compacto (`line-height: 1.02` o `0.9` en números).
* **Uso:** `h1`, `h2`, `h3`, logotipo de la marca (`.marca`) y números secuenciales gigantes (`.momento-numero`).

### B. Lectura y Cuerpo (`--f-texto`): **IBM Plex Sans**
* **Pesos utilizados:** 400 (Regular), 500 (Medium), 600 (SemiBold).
* **Características:** Neo-grotesca con excelente legibilidad en pantallas.
* **Uso:** Párrafos, enlaces del navbar, textos de tarjetas, botones normales.
* **Estilo base del body:** `font: 400 17px/1.65 var(--f-texto)`.

### C. Técnico / Badges / Datos (`--f-mono`): **IBM Plex Mono**
* **Pesos utilizados:** 400 (Regular), 500 (Medium), 700 (Bold).
* **Características:** Ancho fijo industrial, ideal para metadatos, tags y números de pasos.
* **Uso:** Etiquetas de categoría (`.etiqueta`), roles (`.quien`), pasos numéricos circulares (`.vuelo-marca-num`).
* **Estilo habitual:** `font: 500 12px/1 var(--f-mono); letter-spacing: 0.12em - 0.14em; text-transform: uppercase;`.

### Importación de Fuentes vía Google Fonts
Si deseas cargarlas directamente en tu HTML o CSS:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
```

---

## 5. Jerarquía y Escala de Tamaños (Tipometría)

| Elemento / Clase | Familia | Tamaño | Peso | Interlineado | Detalles adicionales |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Title (`.portada h1`)** | `Barlow Condensed` | `clamp(3rem, 7.4vw, 6rem)` | 700 | 1.02 | Uppercase, `letter-spacing: -0.005em`, balance |
| **Números Gigantes (`.momento-numero`)** | `Barlow Condensed` | `4.5rem` | 700 | 0.9 | Color `--linea` (efecto marca de agua sutil) |
| **Titular Cierre (`.cierre h2`)** | `Barlow Condensed` | `clamp(2.6rem, 6vw, 4.6rem)` | 600 | 1.02 | Uppercase, max-width `18ch`, centrado |
| **Título de Sección (`.titulo-seccion`)** | `Barlow Condensed` | `clamp(2.3rem, 5vw, 3.8rem)` | 600 | 1.02 | Uppercase, max-width `20ch` |
| **Subtítulo Módulos (`.momento h3`)** | `Barlow Condensed` | `clamp(2rem, 3.6vw, 2.8rem)` | 600 | 1.02 | Uppercase |
| **Título de Bloque (`.tres h3`)** | `Barlow Condensed` | `2.0rem` | 600 | 1.02 | Uppercase |
| **Tarjeta Persona (`.persona h3`)** | `Barlow Condensed` | `1.7rem` | 600 | 1.02 | Uppercase |
| **Título Beneficio (`.beneficio h3`)** | `Barlow Condensed` | `1.5rem` | 600 | 1.02 | Uppercase |
| **Logotipo Marca (`.marca`)** | `Barlow Condensed` | `1.4rem` | 700 | 1.0 | Uppercase, `letter-spacing: 0.04em` |
| **Bajada Hero (`.portada .bajada`)** | `IBM Plex Sans` | `1.2rem` | 400 | 1.6 | Color `--suave`, max-width `56ch` |
| **Párrafo Intro (`.intro`)** | `IBM Plex Sans` | `1.1rem` | 400 | 1.6 | Color `--suave`, max-width `64ch` |
| **Cuerpo General (`body`)** | `IBM Plex Sans` | `17px` (`~1.06rem`) | 400 | 1.65 | Color `--texto` |
| **Botón General (`.boton`)** | `IBM Plex Sans` | `0.98rem` | 600 | 1.0 | Padding `12px 20px`, borde 1px |
| **Navegación Header (`.nav a`)** | `IBM Plex Sans` | `0.93rem` | 400 | 1.0 | Color `--suave` -> hover `--texto` |
| **Pie de página (`.pie`)** | `IBM Plex Sans` | `0.86rem` | 400 | 1.5 | Color `--suave` |
| **Etiquetas / Badges (`.etiqueta`)** | `IBM Plex Mono` | `12px` | 500 | 1.0 | Uppercase, `letter-spacing: 0.14em`, color `--verde` |

---

## 6. Sistema de Layout y Espaciado

* **Contenedor Principal (`.envoltura`):**
  ```css
  .envoltura {
    max-width: 1200px;
    padding-left: max(16px, env(safe-area-inset-left, 0px));
    padding-right: max(16px, env(safe-area-inset-right, 0px));
    margin: 0 auto;
  }
  ```
* **Separación de Secciones (`.seccion`):**
  ```css
  .seccion {
    border-top: 1px solid var(--linea);
    padding-block: clamp(64px, 9vw, 120px);
  }
  ```
* **Enfoque Accesible (`:focus-visible`):**
  ```css
  :focus-visible {
    outline: 2px solid var(--ambar);
    outline-offset: 3px;
  }
  ```

---

## 7. Componentes de UI Clave

### 1. Barra de Navegación Sticky con Glassmorphism
```css
.cabecera {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  z-index: 20;
  background: color-mix(in srgb, var(--tinta) 88%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--linea);
}

.cabecera .envoltura {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 62px;
}

/* Indicador de punto verde/ámbar con halo */
.marca-punto {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--verde);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--verde) 25%, transparent);
}
```

### 2. Botones Primarios y Secundarios
```css
/* Botón secundario / neutro */
.boton {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  font-size: 0.98rem;
  font-weight: 600;
  text-decoration: none;
  background: transparent;
  color: inherit;
  border: 1px solid var(--linea);
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.boton:hover {
  border-color: var(--suave);
}

/* Botón CTA destacado */
.boton-fuerte {
  background: var(--verde);
  color: #04213c; /* Texto oscuro para contraste */
  border-color: var(--verde);
}

.boton-fuerte:hover {
  filter: brightness(1.08);
}
```

### 3. Tarjeta de Contenedor / Capturas (.captura-marco)
```css
.captura-marco {
  display: block;
  width: 100%;
  background: var(--panel);
  border: 1px solid var(--linea);
  border-radius: 10px;
  box-shadow: 0 30px 80px -30px #000000b3;
  overflow: hidden;
  transition: transform 0.25s ease, border-color 0.25s ease;
}

.captura-marco:hover {
  border-color: var(--suave);
  transform: translateY(-3px);
}
```

### 4. Cuadrícula de Cuadros con Separador de 1px (.personas)
Técnica limpia para generar bordes sutiles entre celdas usando un fondo de contenedor con `gap: 1px`:
```css
.personas {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: var(--linea); /* Actúa como el color de las líneas divisorias */
  border: 1px solid var(--linea);
  border-radius: 10px;
  gap: 1px;
  overflow: hidden;
  margin-top: 48px;
}

.persona {
  background: var(--tinta-2);
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 960px) {
  .personas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 540px) {
  .personas { grid-template-columns: minmax(0, 1fr); }
}
```

### 5. Lista de Viñetas Estilizada (.puntos)
```css
.puntos {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 22px 0 0;
  padding: 0;
  list-style: none;
}

.puntos li {
  position: relative;
  padding-left: 22px;
  color: var(--suave);
}

.puntos li:before {
  content: "";
  position: absolute;
  top: 0.62em;
  left: 0;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--verde);
}

.puntos b {
  color: var(--texto);
  font-weight: 600;
}
```

### 6. Fondo de Cierre / Sección Hero CTA
```css
.cierre {
  border-top: 1px solid var(--linea);
  background: radial-gradient(
    120% 140% at 50% 0%,
    color-mix(in srgb, var(--verde) 14%, var(--tinta)),
    var(--tinta)
  );
  text-align: center;
  padding-block: clamp(72px, 10vw, 130px);
}
```

---

## 8. Recomendaciones de Integración en el Proyecto

1. **Si usas CSS plano (`frontend/styles.css`):**
   Puedes pegar el bloque `:root` al inicio de tu archivo y reutilizar las variables `--tinta`, `--panel`, `--texto`, `--suave` y `--verde`.
2. **Si integras Tailwind CSS:**
   Puedes mapear estos valores en `tailwind.config.js`:
   ```javascript
   theme: {
     extend: {
       colors: {
         tinta: '#04213c',
         'tinta-2': '#072e51',
         panel: '#072e51',
         linea: 'rgba(180, 194, 209, 0.2)',
         suave: '#b4c2d1',
         ambar: '#f5af31',
         verde: '#f5af31'
       },
       fontFamily: {
         display: ['"Barlow Condensed"', 'sans-serif'],
         body: ['"IBM Plex Sans"', 'sans-serif'],
         mono: ['"IBM Plex Mono"', 'monospace']
       }
     }
   }
   ```
3. **Contraste y Accesibilidad (WCAG):**
   El color `#f5af31` (ámbar) sobre fondo `#04213c` (azul noche) tiene un ratio de contraste superior a **8.5:1**, lo cual supera ampliamente el nivel AAA de accesibilidad web. Para botones de fondo `#f5af31`, siempre utilizar texto `#04213c`.

