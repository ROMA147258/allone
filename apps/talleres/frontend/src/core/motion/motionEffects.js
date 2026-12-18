/**
 * Motion Effects Engine - Integración de Motion (motiondivision/motion)
 * Aplica animaciones aceleradas por hardware en el Compositor Layer de la GPU.
 * Respeto estricto a WCAG 2.1 AAA (prefers-reduced-motion).
 */

export class MotionEffects {
  static isMotionAvailable() {
    return typeof window !== 'undefined' && typeof window.Motion !== 'undefined';
  }

  static prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Animación de entrada cinemática para contenedores y tarjetas Bento Grid
   */
  static animateEntrance(containerSelector = '.glass-card, .portal-container') {
    if (!this.isMotionAvailable() || this.prefersReducedMotion()) return;
    const { animate } = window.Motion;

    const container = document.querySelector(containerSelector);
    if (container) {
      animate(
        container,
        {
          opacity: [0, 1],
          transform: ['translate3d(0, 24px, 0) scale(0.98)', 'translate3d(0, 0, 0) scale(1)']
        },
        {
          duration: 0.55,
          easing: [0.16, 1, 0.3, 1]
        }
      );
    }
  }

  /**
   * Animación escalonada para elementos hijos (Stagger List)
   */
  static animateStagger(elementsSelector = '.type-card, .taller-card, .stat-pill, .badge') {
    if (!this.isMotionAvailable() || this.prefersReducedMotion()) return;
    const { animate } = window.Motion;

    const items = document.querySelectorAll(elementsSelector);
    if (!items || items.length === 0) return;

    items.forEach((item, index) => {
      animate(
        item,
        {
          opacity: [0, 1],
          transform: ['translate3d(0, 20px, 0) scale(0.95)', 'translate3d(0, 0, 0) scale(1)']
        },
        {
          duration: 0.45,
          delay: 0.12 + index * 0.08,
          easing: [0.16, 1, 0.3, 1]
        }
      );
    });
  }

  /**
   * Micro-interacciones interactivas en botones y tarjetas
   */
  static attachInteractiveHover(selector = '.type-card, .btn-primary, .btn-secondary') {
    if (!this.isMotionAvailable() || this.prefersReducedMotion()) return;
    const { animate } = window.Motion;

    const elements = document.querySelectorAll(selector);
    elements.forEach((el) => {
      el.addEventListener('pointerenter', () => {
        animate(
          el,
          { transform: 'translate3d(0, -4px, 0) scale(1.015)' },
          { duration: 0.22, easing: [0.33, 1.53, 0.69, 0.99] }
        );
      });

      el.addEventListener('pointerleave', () => {
        animate(
          el,
          { transform: 'translate3d(0, 0, 0) scale(1)' },
          { duration: 0.25, easing: [0.16, 1, 0.3, 1] }
        );
      });

      el.addEventListener('pointerdown', () => {
        animate(
          el,
          { transform: 'translate3d(0, 1px, 0) scale(0.98)' },
          { duration: 0.1, easing: 'ease-out' }
        );
      });

      el.addEventListener('pointerup', () => {
        animate(
          el,
          { transform: 'translate3d(0, -4px, 0) scale(1.015)' },
          { duration: 0.15, easing: 'ease-out' }
        );
      });
    });
  }

  /**
   * Pulso sutil para badges de cupos o alertas institucionales
   */
  static pulseBadge(badgeSelector = '.badge-pulse, .cupos-badge') {
    if (!this.isMotionAvailable() || this.prefersReducedMotion()) return;
    const { animate } = window.Motion;

    const badges = document.querySelectorAll(badgeSelector);
    badges.forEach((b) => {
      animate(
        b,
        {
          transform: ['scale(1)', 'scale(1.06)', 'scale(1)'],
          opacity: [0.95, 1, 0.95]
        },
        {
          duration: 2.4,
          repeat: Infinity,
          easing: 'ease-in-out'
        }
      );
    });
  }

  /**
   * Transición suave al cambiar de paso en formularios
   */
  static transitionStep(hideEl, showEl) {
    if (!this.isMotionAvailable() || this.prefersReducedMotion()) {
      if (hideEl) hideEl.style.display = 'none';
      if (showEl) showEl.style.display = 'block';
      return;
    }

    const { animate } = window.Motion;

    if (hideEl) {
      animate(
        hideEl,
        { opacity: [1, 0], transform: ['translate3d(0, 0, 0)', 'translate3d(-20px, 0, 0)'] },
        { duration: 0.2, easing: 'ease-in' }
      ).finished.then(() => {
        hideEl.style.display = 'none';
        if (showEl) {
          showEl.style.display = 'block';
          animate(
            showEl,
            { opacity: [0, 1], transform: ['translate3d(20px, 0, 0)', 'translate3d(0, 0, 0)'] },
            { duration: 0.3, easing: [0.16, 1, 0.3, 1] }
          );
        }
      });
    } else if (showEl) {
      showEl.style.display = 'block';
      animate(
        showEl,
        { opacity: [0, 1], transform: ['translate3d(0, 16px, 0)', 'translate3d(0, 0, 0)'] },
        { duration: 0.35, easing: [0.16, 1, 0.3, 1] }
      );
    }
  }

  /**
   * Inicialización automática al cargar el DOM
   */
  static init() {
    const run = () => {
      this.animateEntrance();
      this.animateStagger();
      this.attachInteractiveHover();
      this.pulseBadge();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run);
    } else {
      run();
    }
  }
}

// Auto-inicialización si se carga como módulo o script directo
if (typeof window !== 'undefined') {
  window.MotionEffects = MotionEffects;
  MotionEffects.init();
}

