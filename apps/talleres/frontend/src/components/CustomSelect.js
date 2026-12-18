/**
 * CUSTOM SELECT COMPONENT - SKIPER UI & SHADCN INSPIRED
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 05 (Frontend, Diseño & UI/UX)
 * Proporciona un menú desplegable moderno, animado y accesible con iconos,
 * sombras suaves, transiciones fluidas y sincronización nativa 100% con formularios.
 */

(function () {
  const ICON_MAP = {
    // Género
    "masculino": "fas fa-mars",
    "femenino": "fas fa-venus",
    "prefiero no decirlo": "fas fa-user-secret",

    // Vías y Avenidas
    "av. 1 de mayo": "fas fa-road",
    "av. josé lópez pazos": "fas fa-road",
    "manco capac": "fas fa-road",
    "av. julio cesar tello": "fas fa-road",
    "av. 28 de julio": "fas fa-road",
    "otros": "fas fa-pen-fancy",
    "otro": "fas fa-pen-fancy",

    // Seguros
    "sis": "fas fa-heartbeat",
    "essalud": "fas fa-hospital",

    // Nacionalidad
    "peruana": "fas fa-flag",

    // Parentesco (Menor)
    "padre": "fas fa-user-tie",
    "madre": "fas fa-female",
    "tutor legal": "fas fa-user-shield",

    // Estados Admin
    "all": "fas fa-layer-group",
    "todos los estados": "fas fa-layer-group",
    "pagado": "fas fa-check-circle",
    "pendiente": "fas fa-clock"
  };

  class CustomSelect {
    static init() {
      const selects = document.querySelectorAll(".input-group select:not([data-custom-select])");
      selects.forEach((select) => this.enhance(select));

      // Cerrar dropdowns al hacer clic fuera
      if (!this._documentClickBound) {
        document.addEventListener("click", (e) => {
          if (!e.target.closest(".custom-select-wrapper")) {
            this.closeAll();
          }
        });

        // Cerrar con Escape
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            this.closeAll();
          }
        });

        this._documentClickBound = true;
      }
    }

    static enhance(select) {
      if (!select || select.dataset.customSelect) return;
      select.dataset.customSelect = "true";

      const group = select.closest(".input-group");
      if (!group) return;

      group.classList.add("has-custom-select");
      const label = group.querySelector("label");
      const labelText = label && label.textContent.trim() ? label.textContent.trim() : "opción";
      const placeholderText = `Seleccione ${labelText.toLowerCase()}...`;

      // Crear envoltorio
      const wrapper = document.createElement("div");
      wrapper.className = "custom-select-wrapper";

      // Crear botón Trigger
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "custom-select-trigger";
      trigger.setAttribute("aria-haspopup", "listbox");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("tabindex", "0");

      const valueSpan = document.createElement("span");
      valueSpan.className = "custom-select-value";
      valueSpan.innerHTML = `<span class="custom-select-placeholder">${placeholderText}</span>`;

      const arrowIcon = document.createElement("i");
      arrowIcon.className = "fas fa-chevron-down custom-select-arrow";

      trigger.appendChild(valueSpan);
      trigger.appendChild(arrowIcon);

      // Crear Menú Desplegable
      const menu = document.createElement("div");
      menu.className = "custom-select-menu";
      menu.setAttribute("role", "listbox");

      // Poblar opciones desde el <select> original
      const options = Array.from(select.options);
      options.forEach((opt) => {
        if (!opt.value) return; // Omitir el placeholder en blanco

        const optionEl = document.createElement("div");
        optionEl.className = "custom-select-option";
        optionEl.setAttribute("role", "option");
        optionEl.dataset.value = opt.value;

        // Buscar icono en ICON_MAP o fallback
        const lowerVal = opt.value.toLowerCase().trim();
        const iconClass = ICON_MAP[lowerVal] || "fas fa-tag";

        optionEl.innerHTML = `
          <i class="${iconClass} option-icon"></i>
          <span class="option-text">${opt.text}</span>
          <i class="fas fa-check option-check"></i>
        `;

        if (opt.selected && opt.value) {
          optionEl.classList.add("is-selected");
          valueSpan.innerHTML = `<i class="${iconClass} custom-select-val-icon"></i> <span>${opt.text}</span>`;
          group.classList.add("has-value");
        }

        // Selección al hacer clic
        optionEl.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectOption(select, trigger, valueSpan, menu, group, opt.value, opt.text, iconClass);
        });

        menu.appendChild(optionEl);
      });

      // Toggle al hacer clic en el trigger
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggle(trigger, menu, group);
      });

      // Navegación por teclado
      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
          e.preventDefault();
          if (!menu.classList.contains("is-open")) {
            this.open(trigger, menu, group);
          } else if (e.key === "ArrowDown") {
            const firstOpt = menu.querySelector(".custom-select-option");
            if (firstOpt) firstOpt.focus();
          }
        }
      });

      // Ocultar select nativo de forma accesible
      select.classList.add("custom-select-hidden");
      select.setAttribute("tabindex", "-1");
      select.setAttribute("aria-hidden", "true");

      // Montar en el DOM asegurando que el wrapper se inserte antes del label
      // para que el label esté siempre por encima en el apilamiento visual (z-index)
      wrapper.appendChild(trigger);
      wrapper.appendChild(menu);
      if (label) {
        group.insertBefore(wrapper, label);
      } else {
        group.appendChild(wrapper);
      }

      // Si el select ya tiene valor por defecto
      if (select.value) {
        const selectedOpt = options.find((o) => o.value === select.value);
        if (selectedOpt) {
          const iconClass = ICON_MAP[selectedOpt.value.toLowerCase().trim()] || "fas fa-tag";
          valueSpan.innerHTML = `<i class="${iconClass} custom-select-val-icon"></i> <span>${selectedOpt.text}</span>`;
          group.classList.add("has-value");
        }
      }

      // Sincronizar si cambia el select externamente
      select.addEventListener("change", () => {
        if (!select.value) {
          valueSpan.innerHTML = `<span class="custom-select-placeholder">${placeholderText}</span>`;
          group.classList.remove("has-value");
          menu.querySelectorAll(".custom-select-option").forEach((opt) => opt.classList.remove("is-selected"));
        } else {
          const matchedOpt = Array.from(select.options).find((o) => o.value === select.value);
          if (matchedOpt) {
            const icon = ICON_MAP[matchedOpt.value.toLowerCase().trim()] || "fas fa-tag";
            valueSpan.innerHTML = `<i class="${icon} custom-select-val-icon"></i> <span>${matchedOpt.text}</span>`;
            group.classList.add("has-value");
          }
        }
      });
    }

    static toggle(trigger, menu, group) {
      if (menu.classList.contains("is-open")) {
        this.close(trigger, menu, group);
      } else {
        this.closeAll();
        this.open(trigger, menu, group);
      }
    }

    static open(trigger, menu, group) {
      // Calcular si debe abrir hacia arriba (si está muy cerca del final de la pantalla)
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow < 260 && rect.top > 260) {
        menu.classList.add("open-upward");
      } else {
        menu.classList.remove("open-upward");
      }

      menu.classList.add("is-open");
      trigger.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      group.classList.add("is-open");
    }

    static close(trigger, menu, group) {
      menu.classList.remove("is-open");
      trigger.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      group.classList.remove("is-open");
    }

    static closeAll() {
      document.querySelectorAll(".custom-select-menu.is-open").forEach((menu) => {
        const wrapper = menu.closest(".custom-select-wrapper");
        if (wrapper) {
          const trigger = wrapper.querySelector(".custom-select-trigger");
          const group = wrapper.closest(".input-group");
          if (trigger) {
            trigger.classList.remove("is-open");
            trigger.setAttribute("aria-expanded", "false");
          }
          if (group) group.classList.remove("is-open");
        }
        menu.classList.remove("is-open");
      });
    }

    static selectOption(select, trigger, valueSpan, menu, group, value, text, iconClass) {
      // Actualizar opción activa visualmente
      menu.querySelectorAll(".custom-select-option").forEach((opt) => {
        if (opt.dataset.value === value) {
          opt.classList.add("is-selected");
        } else {
          opt.classList.remove("is-selected");
        }
      });

      // Actualizar valor en trigger
      valueSpan.innerHTML = `<i class="${iconClass} custom-select-val-icon"></i> ${text}`;
      group.classList.add("has-value");
      trigger.classList.remove("is-invalid");

      // Actualizar select nativo y disparar eventos para reactividad
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      select.dispatchEvent(new Event("input", { bubbles: true }));

      // Cerrar menú
      this.close(trigger, menu, group);
      trigger.focus();
    }

    static sync(select) {
      if (!select) return;
      const group = select.closest(".input-group");
      if (!group) return;

      const trigger = group.querySelector(".custom-select-trigger");
      const valueSpan = group.querySelector(".custom-select-value");
      const menu = group.querySelector(".custom-select-menu");
      if (!trigger || !valueSpan || !menu) return;

      const val = select.value;
      const label = group.querySelector("label");
      const labelText = label && label.textContent.trim() ? label.textContent.trim() : "opción";
      const placeholderText = `Seleccione ${labelText.toLowerCase()}...`;

      if (!val) {
        valueSpan.innerHTML = `<span class="custom-select-placeholder">${placeholderText}</span>`;
        group.classList.remove("has-value");
        menu.querySelectorAll(".custom-select-option").forEach((o) => o.classList.remove("is-selected"));
      } else {
        const opt = Array.from(select.options).find((o) => o.value === val);
        if (opt) {
          const iconClass = ICON_MAP[val.toLowerCase().trim()] || "fas fa-tag";
          valueSpan.innerHTML = `<i class="${iconClass} custom-select-val-icon"></i> <span>${opt.text}</span>`;
          group.classList.add("has-value");
          menu.querySelectorAll(".custom-select-option").forEach((o) => {
            if (o.dataset.value === val) o.classList.add("is-selected");
            else o.classList.remove("is-selected");
          });
        }
      }
    }

    /**
     * Valida que todos los select obligatorios tengan selección antes de continuar
     */
    static validate(form) {
      if (!form) return true;
      let isValid = true;
      let firstInvalidTrigger = null;

      const requiredSelects = form.querySelectorAll(".input-group select[required]");
      requiredSelects.forEach((sel) => {
        // Ignorar si está en un contenedor oculto
        if (sel.offsetParent === null && !sel.classList.contains("custom-select-hidden")) return;
        const group = sel.closest(".input-group");
        if (group && group.offsetParent === null) return;

        const trigger = group ? group.querySelector(".custom-select-trigger") : null;
        if (!sel.value) {
          isValid = false;
          if (trigger) {
            trigger.classList.add("is-invalid");
            if (!firstInvalidTrigger) firstInvalidTrigger = trigger;
          }
        } else {
          if (trigger) trigger.classList.remove("is-invalid");
        }
      });

      if (!isValid && firstInvalidTrigger) {
        firstInvalidTrigger.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalidTrigger.focus();
      }

      return isValid;
    }
  }

  if (typeof window !== "undefined") {
    window.CustomSelect = CustomSelect;
    document.addEventListener("DOMContentLoaded", () => CustomSelect.init());
  }
})();

