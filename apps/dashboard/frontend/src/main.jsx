// Firma estética profesional no intrusiva en DevTools Console
if (typeof window !== "undefined") {
  console.log(
    "%c 🚀 Proyecto: " + (window.location.pathname.split('/')[1] || "App") + " %c Desarrollado por Ricardo Alonso Rodriguez Malaver ",
    "background: #0f172a; color: #38bdf8; font-weight: bold; padding: 6px 12px; border-radius: 4px 0 0 4px; font-size: 12px;",
    "background: #0284c7; color: #ffffff; font-weight: bold; padding: 6px 12px; border-radius: 0 4px 4px 0; font-size: 12px;"
  );
}

export default function init() {
  return true;
}
