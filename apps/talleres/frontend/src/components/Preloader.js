/**
 * ORQUESTADOR DEL PRELOADER DINÁMICO DE TALLERES MUNICIPALES
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 05
 */

class Preloader {
  static init() {
    if (document.getElementById("c3-preloader-overlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "c3-preloader-overlay";
    overlay.innerHTML = `
      <div class="c3-preloader-workshop" role="status" aria-label="Cargando Talleres Municipales">
        <!-- Aura resplandeciente multicapa -->
        <div class="c3-preloader-glow"></div>

        <!-- Anillos orbitales giratorios -->
        <div class="c3-preloader-orbit-outer"></div>
        <div class="c3-preloader-orbit-inner"></div>

        <!-- Insignia Central con Icono de Talleres -->
        <div class="c3-preloader-badge">
          <i class="c3-preloader-icon fas fa-swimmer" id="c3-loader-icon"></i>
        </div>

        <!-- Textos institucionales y disciplinas dinámicas -->
        <div class="c3-preloader-text-wrap">
          <div class="c3-preloader-muni">
            <i class="fas fa-landmark"></i> Goberna
          </div>
          <div class="c3-preloader-title">Talleres Municipales 2026</div>
          <div class="c3-preloader-pill" id="c3-discipline-pill">
            <span class="c3-pulse-dot"></span>
            <span id="c3-discipline-text">Natación & Deportes Acuáticos</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Disciplinas de talleres para alternar dinámicamente
    const disciplines = [
      { icon: "fas fa-swimmer", text: "Natación & Deportes Acuáticos" },
      { icon: "fas fa-futbol", text: "Fútbol, Vóley y Atletismo" },
      { icon: "fas fa-palette", text: "Arte, Dibujo y Pintura" },
      { icon: "fas fa-music", text: "Danza, Marinera y Música" },
      { icon: "fas fa-chess", text: "Ajedrez y Estrategia" },
      { icon: "fas fa-award", text: "Formación & Superación 2026" }
    ];

    let currentIndex = 0;
    const iconEl = document.getElementById("c3-loader-icon");
    const textEl = document.getElementById("c3-discipline-text");

    this._cycleInterval = setInterval(() => {
      currentIndex = (currentIndex + 1) % disciplines.length;
      const d = disciplines[currentIndex];
      if (iconEl && textEl) {
        iconEl.className = `c3-preloader-icon ${d.icon} icon-cycle-anim`;
        textEl.textContent = d.text;
        setTimeout(() => {
          if (iconEl) iconEl.classList.remove("icon-cycle-anim");
        }, 300);
      }
    }, 550);

    // Buffer de estabilización (~800ms) y fail-safe de seguridad a los 3.0s
    window.addEventListener("load", () => {
      setTimeout(() => this.hide(), 800);
    });

    setTimeout(() => this.hide(), 3000);
  }

  static hide() {
    const overlay = document.getElementById("c3-preloader-overlay");
    if (overlay && !overlay.classList.contains("hidden")) {
      overlay.classList.add("hidden");
      if (this._cycleInterval) {
        clearInterval(this._cycleInterval);
        this._cycleInterval = null;
      }
      window.dispatchEvent(new Event("resize"));
    }
  }

  static show() {
    const overlay = document.getElementById("c3-preloader-overlay");
    if (overlay) {
      overlay.classList.remove("hidden");
    }
  }
}

if (typeof window !== "undefined") {
  window.Preloader = Preloader;
  document.addEventListener("DOMContentLoaded", () => Preloader.init());
}
