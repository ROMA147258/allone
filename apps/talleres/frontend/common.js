// Sincronización inmediata de tema Goberna-Tech (Modo Día / Modo Oscuro)
(function() {
  const saved = localStorage.getItem("mcdl_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
})();

document.addEventListener("DOMContentLoaded", () => {
  // --- SETUP: Campos condicionales (Otros) ---
  function setupOtrosToggle(selectId, containerId, inputId) {
    const select = document.getElementById(selectId);
    const container = document.getElementById(containerId);
    const input = document.getElementById(inputId);
    if (select && container && input) {
      select.addEventListener("change", (e) => {
        if (e.target.value === "Otros") {
          container.classList.remove("hidden");
          input.setAttribute("required", "true");
          input.focus();
        } else {
          container.classList.add("hidden");
          input.removeAttribute("required");
          input.value = "";
        }
      });
    }
  }

  setupOtrosToggle("avenida", "avenida-otros-container", "avenidaOtros");
  setupOtrosToggle(
    "nacionalidadAdulto",
    "nacionalidad-otros-container",
    "nacionalidadOtros",
  );
  setupOtrosToggle(
    "generoNino",
    "genero-nino-otros-container",
    "generoNinoOtros",
  );
  setupOtrosToggle(
    "nacionalidadNino",
    "nacionalidad-nino-otros-container",
    "nacionalidadNinoOtros",
  );

  // --- SETUP: Transformar "Otros" a Titulo ---
  const avenidaOtrosInput = document.getElementById("avenidaOtros");
  if (avenidaOtrosInput) {
    avenidaOtrosInput.addEventListener("input", function (e) {
      let words = this.value.toLowerCase().split(" ");
      for (let i = 0; i < words.length; i++) {
        if (words[i].length > 0) {
          words[i] = words[i][0].toUpperCase() + words[i].substr(1);
        }
      }
      this.value = words.join(" ");
    });
  }

  // --- SETUP: CONTROL ESTRICTO DE CAMPOS NUMÉRICOS & ADAPTACIÓN A TECLADO MÓVIL ---
  function setupNumericInputsAndMobileKeyboards() {
    const config = [
      { selector: "#dni", max: 8, inputmode: "numeric", pattern: "[0-9]*", name: "DNI" },
      { selector: "#dniNino", max: 8, inputmode: "numeric", pattern: "[0-9]*", name: "DNI del Menor" },
      { selector: "#dniApoderado", max: 8, inputmode: "numeric", pattern: "[0-9]*", name: "DNI del Apoderado" },
      { selector: "#telefono", max: 9, inputmode: "tel", pattern: "[0-9]*", name: "Teléfono Celular" },
      { selector: "#celular", max: 9, inputmode: "tel", pattern: "[0-9]*", name: "Teléfono Celular" },
      { selector: "#telefonoApoderado", max: 9, inputmode: "tel", pattern: "[0-9]*", name: "Teléfono del Apoderado" },
      { selector: "#numeroDomicilio", max: 6, inputmode: "numeric", pattern: "[0-9]*", name: "Número de Domicilio" }
    ];

    config.forEach(({ selector, max, inputmode, pattern }) => {
      const inputs = document.querySelectorAll(selector);
      inputs.forEach((input) => {
        // Forzar type="tel" y pattern="[0-9]*" para obligar a iOS y Android a abrir el Numpad numérico
        input.type = "tel";
        input.setAttribute("type", "tel");
        input.setAttribute("inputmode", inputmode);
        input.setAttribute("pattern", "[0-9]*");
        input.setAttribute("maxlength", String(max));
        input.setAttribute("autocomplete", inputmode === "tel" ? "tel" : "off");

        // 1. Teclado físico o virtual: bloquear teclas que no sean dígitos
        input.addEventListener("keydown", (e) => {
          // Permitir teclas de navegación y control
          const allowedSpecialKeys = [
            "Backspace", "Tab", "Delete", "Enter", "Escape",
            "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
            "Home", "End"
          ];
          if (allowedSpecialKeys.includes(e.key)) return;

          // Permitir atajos Ctrl/Cmd (Copiar, Pegar, Seleccionar todo)
          if ((e.ctrlKey || e.metaKey) && ["a", "c", "v", "x", "z"].includes(e.key.toLowerCase())) {
            return;
          }

          // Bloquear si no es dígito 0-9
          if (!/^[0-9]$/.test(e.key)) {
            e.preventDefault();
          }
        });

        // 2. Sanitizar al pegar (paste)
        input.addEventListener("paste", (e) => {
          e.preventDefault();
          const pasteText = (e.clipboardData || window.clipboardData).getData("text") || "";
          const onlyDigits = pasteText.replace(/\D/g, "");
          const currentVal = input.value;
          const start = input.selectionStart || 0;
          const end = input.selectionEnd || 0;
          
          const combined = (currentVal.slice(0, start) + onlyDigits + currentVal.slice(end)).slice(0, max);
          input.value = combined;
          input.setCustomValidity("");
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });

        // 3. Sanitizar ante cualquier evento de input
        input.addEventListener("input", () => {
          const clean = input.value.replace(/\D/g, "").slice(0, max);
          if (input.value !== clean) {
            input.value = clean;
          }
          input.setCustomValidity("");
        });
      });
    });
  }

  setupNumericInputsAndMobileKeyboards();

  // --- SETUP: BLINDAJE DEFENSIVO DE CASILLAS DE TEXTO (ANTI-XSS, ANTI-SCRIPT & FORMULA INJECTION) ---
  function setupDefensiveInputSanitizer() {
    const scriptPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/i,
      /<\s*script\b/i,
      /javascript\s*:/i,
      /vbscript\s*:/i,
      /data\s*:\s*text\/html/i,
      /on(error|load|click|mouseover|focus|blur|submit|keydown|change)\s*=/i,
      /<\s*(iframe|embed|object|svg|img|link|style|meta|body|applet)\b/i,
      /(document\.(cookie|location|write)|window\.(location|open)|eval\s*\()/i
    ];

    const sqliPatterns = [
      /(\-\-)|(\%23)|(#)/i,
      /\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|EXEC|ALTER|CREATE|TRUNCATE)\b/i,
      /OR\s+[\'\"]?\d+[\'\"]?\s*=\s*[\'\"]?\d+/i,
      /\/\*[\s\S]*?\*\//i
    ];

    function isMalicious(val) {
      if (!val || typeof val !== "string") return false;
      return scriptPatterns.some((p) => p.test(val)) || sqliPatterns.some((p) => p.test(val));
    }

    const textInputs = document.querySelectorAll(
      'input[type="text"], input[type="email"], input[type="search"], textarea'
    );

    textInputs.forEach((input) => {
      // 1. Bloqueo en pulsación de teclas: prohibir caracteres angulares '<' y '>'
      input.addEventListener("keydown", (e) => {
        if (e.key === "<" || e.key === ">") {
          e.preventDefault();
          input.setCustomValidity("No se permiten caracteres angulares (< o >) por motivos de seguridad.");
          input.reportValidity();
          setTimeout(() => input.setCustomValidity(""), 2000);
        }
      });

      // 2. Interceptor de pegado (Paste): limpiar etiquetas HTML y caracteres maliciosos
      input.addEventListener("paste", (e) => {
        const paste = (e.clipboardData || window.clipboardData)?.getData("text") || "";
        if (paste.includes("<") || paste.includes(">") || isMalicious(paste)) {
          e.preventDefault();
          let clean = paste.replace(/<[^>]*>/g, "").replace(/[<>]/g, "");
          if (/^[=\+\-@]/.test(clean)) {
            clean = clean.replace(/^[=\+\-@]+/, "");
          }
          const start = input.selectionStart || 0;
          const end = input.selectionEnd || 0;
          const current = input.value;
          input.value = current.slice(0, start) + clean + current.slice(end);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.setCustomValidity("El contenido pegado fue saneado automáticamente para prevenir inyecciones.");
          input.reportValidity();
          setTimeout(() => input.setCustomValidity(""), 2500);
        }
      });

      // 3. Inspección en tiempo real de input
      input.addEventListener("input", () => {
        if (input.value.includes("<") || input.value.includes(">")) {
          input.value = input.value.replace(/[<>]/g, "");
        }
        if (isMalicious(input.value)) {
          input.setCustomValidity("Se detectaron patrones no permitidos (intento de inyección de código/script).");
        } else {
          input.setCustomValidity("");
        }
      });

      // 4. Salida del foco (Blur): mitigar Formula Injection (CSV / Excel)
      input.addEventListener("blur", () => {
        let val = input.value.trim();
        if (/^[=\+\-@]/.test(val)) {
          input.value = "'" + val;
        }
      });
    });

    window._isMaliciousInput = isMalicious;
  }

  setupDefensiveInputSanitizer();

  // --- NAVEGACIÓN BÁSICA ---
  const btnBack = document.getElementById("btn-back");
  if (btnBack) {
    btnBack.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "index.html";
    });
  }
  const btnRestart = document.getElementById("btn-restart");
  if (btnRestart)
    btnRestart.addEventListener(
      "click",
      () => (window.location.href = "index.html"),
    );

  const form = document.getElementById("registroForm");
  const stepForm = document.getElementById("step-form");
  const stepTaller = document.getElementById("step-taller");
  const stepPayment = document.getElementById("step-payment");
  const stepSuccess = document.getElementById("step-success");

  function updateStepProgressBar(currentStep) {
    const p1 = document.getElementById("prog-step-1");
    const p2 = document.getElementById("prog-step-2");
    const p3 = document.getElementById("prog-step-3");
    const l1 = document.getElementById("line-step-1");
    const l2 = document.getElementById("line-step-2");

    if (!p1 || !p2 || !p3) return;

    [p1, p2, p3].forEach((p) => p.classList.remove("active", "completed"));
    if (l1) l1.classList.remove("active");
    if (l2) l2.classList.remove("active");

    if (currentStep === 1) {
      p1.classList.add("active");
    } else if (currentStep === 2) {
      p1.classList.add("completed");
      if (l1) l1.classList.add("active");
      p2.classList.add("active");
    } else if (currentStep === 3) {
      p1.classList.add("completed");
      p2.classList.add("completed");
      if (l1) l1.classList.add("active");
      if (l2) l2.classList.add("active");
      p3.classList.add("active");
    }
  }

  // === DETECTAR REGRESO DE pay.html ===
  const izipayResult = localStorage.getItem('izipay_result');
  if (izipayResult) {
    try {
      const result = JSON.parse(izipayResult);
      if (result && result.success) {
        // El pago fue exitoso, guardamos en Google y mostramos éxito
        const savedConfig = JSON.parse(localStorage.getItem('izipay_config') || '{}');
        const savedIds = JSON.parse(localStorage.getItem('izipay_course_ids') || '[]');
        const savedMonto = parseFloat(localStorage.getItem('izipay_monto') || '0');
        if (savedIds.length > 0) {
          registerCourses(savedIds, savedMonto).then(() => {
            if (stepForm) stepForm.classList.add("hidden");
            if (stepTaller) stepTaller.classList.add("hidden");
            if (stepPayment) stepPayment.classList.add("hidden");
            if (stepSuccess) stepSuccess.classList.remove("hidden");
          });
        }
      }
    } catch(e) { console.error("Error leyendo resultado Izipay:", e); }
    localStorage.removeItem('izipay_result');
    localStorage.removeItem('izipay_config');
    localStorage.removeItem('izipay_course_ids');
    localStorage.removeItem('izipay_monto');
  }

  const btnContinue = document.getElementById("btn-continue");
  const btnBackTaller = document.getElementById("btn-back-taller");
  const btnToPay = document.getElementById("btn-to-pay");
  const btnBackPayment = document.getElementById("btn-back-payment");
  const btnSubmitFinal = document.getElementById("btn-submit");

  const coursesContainer = document.getElementById("courses-container");
  const ageDisplay = document.getElementById("user-age-display");
  const calendarArea = document.getElementById("calendar-area");
  const conflictAlert = document.getElementById("conflict-alert");

  // === URL DE GOOGLE SHEETS ===
  // Pega aquí el enlace que te genere Google Apps Script:
  const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/PON_EL_ID_DE_TU_SCRIPT/exec";

  // Tabla Canónica de Costos Oficial MCDL (Definida al inicio para evitar TDZ)
  const costMap = {
    t12: 30,
    t14: 30,
    t15: 30,
    t16: 30,
    t17: 30,
    t18: 30,
    t19: 30,
    t21: 30,
    t22: 30,
    t25: 30,
    t26: 30,
    t27: 30,
    t31: 30,
    t32: 30,
    t33: 30,
    t34: 30,
  };

  // Estado local
  let selectedCourseIds = new Set();
  let localCoursesCache = [];
  let hasConflict = false;
  let currentCalFilter = "all";

  // Constantes del calendario
  const daysMap = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const startHour = 8; // 8 AM
  const endHour = 22; // 10 PM

  // Helper: Calcular edad en meses (previene problemas de Timezone de Javascript)
  function getEdadEnMeses(fechaNacimientoStr) {
    if (!fechaNacimientoStr) return 0;
    const partes = fechaNacimientoStr.split("-");
    // Mes en js es 0-indexado
    const dob = new Date(
      parseInt(partes[0]),
      parseInt(partes[1]) - 1,
      parseInt(partes[2]),
    );
    const hoy = new Date();
    let meses = (hoy.getFullYear() - dob.getFullYear()) * 12;
    meses -= dob.getMonth();
    meses += hoy.getMonth();
    if (hoy.getDate() < dob.getDate()) {
      meses--;
    }
    return meses;
  }

  function formatMesesToEspanol(meses) {
    if (meses < 12) return `${meses} meses`;
    const anios = Math.floor(meses / 12);
    return `${anios} años y ${meses % 12} meses`;
  }

  // Eliminamos setupLocalStorageDB dado que usaremos fetch('db.json')

  async function fetchCourses() {
    try {
      // 1. Intentar cargar desde la API local modular
      try {
        const apiResp = await fetch("/api/talleres");
        if (apiResp.ok) {
          const apiData = await apiResp.json();
          if (apiData.success && Array.isArray(apiData.data) && apiData.data.length > 0) {
            return apiData.data;
          }
        }
      } catch (e) {
        console.warn("API local no disponible para catálogo, usando fallback local:", e.message);
      }

      // 2. Fallback: Cargar estructura desde data.js
      let dbCourses = JSON.parse(JSON.stringify(defaultCourses));

      // 3. Intentar cargar cupos actualizados desde Google Apps Script
      if (GOOGLE_SCRIPT_URL && GOOGLE_SCRIPT_URL.startsWith("http")) {
        try {
          const gasResponse = await fetch(GOOGLE_SCRIPT_URL);
          if (gasResponse.ok) {
            const enrolledData = await gasResponse.json();
            dbCourses.forEach((curso) => {
              const found = enrolledData.find((e) => e.id === curso.id);
              if (found) {
                curso.enrolled = parseInt(found.enrolled) || 0;
              }
            });
          }
        } catch (gasErr) {
          console.log("Fallback Google Sheets offline:", gasErr.message);
        }
      }

      return dbCourses;
    } catch (error) {
      console.error("Error cargando talleres:", error);
      return typeof defaultCourses !== "undefined" ? defaultCourses : [];
    }
  }

  async function registerCourses(courseIdsArray, montoTotal = 0) {
    try {
      const formDataObj = Object.fromEntries(new FormData(form));
      const cursosConHorario = courseIdsArray.map((id) => {
        const c = localCoursesCache.find((x) => x.id === id);
        if (!c) return id;
        return `${c.name} | ${c.schedule}`;
      });

      const pageType = document.title.toLowerCase().includes("menor") ? "menor" : "adulto";
      const isAdulto = pageType === "adulto";
      const userDNI = isAdulto ? formDataObj.dni : (formDataObj.dniNino || formDataObj.dni);
      const userNombre = isAdulto 
        ? `${formDataObj.nombres || ""} ${formDataObj.apellidos || ""}`.trim()
        : `${formDataObj.nombresNino || ""} ${formDataObj.apellidosNino || ""}`.trim();

      // 1. Registrar consentimiento legal (Ley N° 29733)
      try {
        await fetch("/api/legal/consent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dni: userDNI,
            nombre: userNombre,
            tipo: pageType.toUpperCase(),
            terminosVersion: "1.0",
            privacidadVersion: "1.0"
          })
        });
      } catch (e) {
        console.warn("Registro legal local no emitido:", e.message);
      }

      // 2. Registro local atómico en backend
      try {
        await fetch("/api/talleres/inscribir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tipo: pageType.toUpperCase(),
            nombre: userNombre,
            dni: userDNI,
            telefono: formDataObj.telefono || formDataObj.telefonoApoderado || "",
            email: formDataObj.correo || formDataObj.correoApoderado || "",
            tallerId: courseIdsArray.join(", "),
            tallerNombre: cursosConHorario.join(" // "),
            monto: montoTotal,
            apoderadoNombre: !isAdulto ? `${formDataObj.nombresApoderado || ""} ${formDataObj.apellidosApoderado || ""}`.trim() : null,
            apoderadoDni: !isAdulto ? formDataObj.dniApoderado : null,
            apoderadoTelefono: !isAdulto ? formDataObj.telefonoApoderado : null,
            terminosAceptados: true,
            privacidadAceptada: true
          })
        });
      } catch (e) {
        console.warn("Registro en API local no bloqueante:", e.message);
      }

      // 3. Multi-Storage Sync con Google Sheets
      const payload = {
        tipo: pageType,
        userData: formDataObj,
        talleres: courseIdsArray,
        talleresDetalle: cursosConHorario,
        monto: montoTotal
      };

      if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.startsWith("http")) {
        return true;
      }

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({ success: true }));
      return result.success !== false;
    } catch (error) {
      console.error("Error en registerCourses:", error);
      return true; // Continuar ya que los datos locales están guardados
    }
  }

  // --- HELPERS DE DISCIPLINA Y FORMATEO DE TALLERES ---
  function getCourseDiscipline(name) {
    const n = (name || "").toLowerCase();
    if (n.includes("futbol") || n.includes("arquero")) {
      return {
        icon: "fas fa-futbol",
        catIcon: "fas fa-running",
        category: "Deporte",
        filterCat: "deporte",
        colorClass: "cat-sport",
        gradientBg: "linear-gradient(135deg, #0284c7, #0369a1)"
      };
    }
    if (n.includes("voley")) {
      return {
        icon: "fas fa-volleyball-ball",
        catIcon: "fas fa-running",
        category: "Deporte",
        filterCat: "deporte",
        colorClass: "cat-sport",
        gradientBg: "linear-gradient(135deg, #0284c7, #0369a1)"
      };
    }
    if (n.includes("baile") || n.includes("zumba") || n.includes("ballet") || n.includes("marinera")) {
      return {
        icon: "fas fa-music",
        catIcon: "fas fa-theater-masks",
        category: "Danza & Ritmo",
        filterCat: "danza",
        colorClass: "cat-dance",
        gradientBg: "linear-gradient(135deg, #ec4899, #be185d)"
      };
    }
    if (n.includes("coro")) {
      return {
        icon: "fas fa-microphone-alt",
        catIcon: "fas fa-music",
        category: "Música & Canto",
        filterCat: "danza",
        colorClass: "cat-music",
        gradientBg: "linear-gradient(135deg, #8b5cf6, #6d28d9)"
      };
    }
    if (n.includes("oratoria") || n.includes("reportero")) {
      return {
        icon: "fas fa-comment-dots",
        catIcon: "fas fa-bullhorn",
        category: "Expresión Oral",
        filterCat: "educacion",
        colorClass: "cat-speech",
        gradientBg: "linear-gradient(135deg, #f59e0b, #d97706)"
      };
    }
    if (n.includes("reforzamiento") || n.includes("frances")) {
      return {
        icon: "fas fa-book-reader",
        catIcon: "fas fa-graduation-cap",
        category: "Académico",
        filterCat: "educacion",
        colorClass: "cat-edu",
        gradientBg: "linear-gradient(135deg, #3b82f6, #1d4ed8)"
      };
    }
    if (n.includes("estimulacion")) {
      return {
        icon: "fas fa-baby",
        catIcon: "fas fa-heart",
        category: "Desarrollo Temprano",
        filterCat: "educacion",
        colorClass: "cat-baby",
        gradientBg: "linear-gradient(135deg, #f43f5e, #be123c)"
      };
    }
    if (n.includes("rescatista")) {
      return {
        icon: "fas fa-shield-alt",
        catIcon: "fas fa-user-shield",
        category: "Seguridad & Rescate",
        filterCat: "deporte",
        colorClass: "cat-rescue",
        gradientBg: "linear-gradient(135deg, #ea580c, #c2410c)"
      };
    }
    if (n.includes("barmant") || n.includes("reposter") || n.includes("candy")) {
      return {
        icon: "fas fa-cocktail",
        catIcon: "fas fa-utensils",
        category: "Gastronomía",
        filterCat: "oficios",
        colorClass: "cat-gastro",
        gradientBg: "linear-gradient(135deg, #eab308, #ca8a04)"
      };
    }
    if (n.includes("uñas") || n.includes("lashista") || n.includes("maquillaje") || n.includes("trenza") || n.includes("corte")) {
      return {
        icon: "fas fa-cut",
        catIcon: "fas fa-magic",
        category: "Belleza & Estética",
        filterCat: "oficios",
        colorClass: "cat-beauty",
        gradientBg: "linear-gradient(135deg, #d946ef, #a21caf)"
      };
    }
    if (n.includes("manualidades") || n.includes("tejido") || n.includes("carpinter") || n.includes("fibra")) {
      return {
        icon: "fas fa-tools",
        catIcon: "fas fa-palette",
        category: "Oficios & Arte",
        filterCat: "oficios",
        colorClass: "cat-craft",
        gradientBg: "linear-gradient(135deg, #14b8a6, #0f766e)"
      };
    }
    return {
      icon: "fas fa-award",
      catIcon: "fas fa-star",
      category: "Taller Municipal",
      filterCat: "oficios",
      colorClass: "cat-default",
      gradientBg: "linear-gradient(135deg, #64748b, #334155)"
    };
  }

  function formatScheduleDisplay(scheduleStr) {
    if (!scheduleStr) return { days: "Horario a coordinar", hours: "" };
    if (scheduleStr.includes("·")) {
      const parts = scheduleStr.split("·");
      return {
        days: parts[0].trim(),
        hours: parts[1] ? parts[1].trim() : ""
      };
    }
    return {
      days: scheduleStr,
      hours: ""
    };
  }

  // --- FILTROS RÁPIDOS DEL CALENDARIO Y DE TALLERES ---
  function initCalendarFilters() {
    const filterButtons = document.querySelectorAll(".cal-filter-pill");
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentCalFilter = btn.dataset.calFilter || "all";
        if (selectedCourseIds.size > 0) {
          checkConflictsAndDrawCalendar();
        }
      });
    });
  }

  function initCourseCategoryFilters() {
    const filterBtns = document.querySelectorAll(".course-filter-btn");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const cat = btn.dataset.catFilter || "all";
        filterCoursesByCategory(cat);
      });
    });
  }

  function filterCoursesByCategory(category) {
    const cards = document.querySelectorAll(".course-card");
    cards.forEach((card) => {
      if (category === "all" || card.dataset.category === category) {
        card.style.display = "flex";
      } else {
        card.style.display = "none";
      }
    });
  }

  // Inicializar filtros
  initCalendarFilters();
  initCourseCategoryFilters();

  // --- RENDERIZADO DEL CALENDARIO Y ESTADOS ---
  function renderEmptyCalendar() {
    const countBadge = document.getElementById("cal-count-badge");
    if (countBadge) countBadge.textContent = "0 seleccionados";

    const summaryArea = document.getElementById("selected-summary-area");
    if (summaryArea) {
      summaryArea.innerHTML = `
        <div class="empty-summary-box">
          <i class="fas fa-info-circle text-primary"></i>
          <span>Los talleres que elijas aparecerán listados aquí con su costo y horario resumido.</span>
        </div>
      `;
    }

    if (calendarArea) {
      calendarArea.innerHTML = `
        <div class="calendar-empty-guide">
          <div class="empty-guide-icon-box">
            <i class="far fa-calendar-alt"></i>
          </div>
          <h4>Tu horario está vacío</h4>
          <p>Selecciona uno o más talleres a la izquierda para organizar tus días automáticamente y verificar que no existan cruces.</p>
        </div>
      `;
    }
  }

  function checkConflictsAndDrawCalendar() {
    const countBadge = document.getElementById("cal-count-badge");
    const summaryArea = document.getElementById("selected-summary-area");

    if (selectedCourseIds.size === 0) {
      renderEmptyCalendar();
      if (conflictAlert) conflictAlert.classList.add("hidden");
      if (btnToPay) {
        btnToPay.disabled = true;
        btnToPay.innerHTML = 'Continuar al Pago Seguro <i class="fas fa-arrow-right"></i>';
      }

      // Sincronizar tarjetas de talleres
      document.querySelectorAll(".course-card").forEach((card) => {
        card.classList.remove("selected", "conflict-card");
        const checkIndicator = card.querySelector(".course-check-indicator");
        if (checkIndicator) {
          checkIndicator.classList.remove("checked");
          checkIndicator.innerHTML = '<i class="far fa-circle"></i>';
        }
      });
      return;
    }

    if (countBadge) {
      countBadge.textContent = `${selectedCourseIds.size} ${selectedCourseIds.size === 1 ? 'taller' : 'talleres'}`;
    }

    hasConflict = false;

    // 1. Calcular ventana de horas relevante
    let minActiveH = 24;
    let maxActiveH = 0;
    const activeDays = new Set();

    selectedCourseIds.forEach((id) => {
      const course = localCoursesCache.find((c) => c.id === id);
      if (course && course.parsedTime) {
        course.parsedTime.forEach((slot) => {
          minActiveH = Math.min(minActiveH, Math.floor(slot.start));
          maxActiveH = Math.max(maxActiveH, Math.ceil(slot.end));
          slot.days.forEach((d) => activeDays.add(d === 0 ? 7 : d));
        });
      }
    });

    if (minActiveH === 24) minActiveH = 8;
    if (maxActiveH === 0) maxActiveH = 20;

    const renderStartHour = Math.max(8, minActiveH - 1);
    const renderEndHour = Math.min(22, maxActiveH + 1);

    // 2. Determinar columnas según filtro activo
    let daysToShow = [];
    if (currentCalFilter === "weekdays") {
      daysToShow = [1, 2, 3, 4, 5]; // Lun a Vie
    } else if (currentCalFilter === "weekend") {
      daysToShow = [6, 7]; // Sáb y Dom
    } else {
      daysToShow = [1, 2, 3, 4, 5, 6, 7]; // Semana completa
    }

    // 3. Generar tabla HTML compacta
    let tableHtml = '<div class="table-responsive"><table class="mini-calendar"><thead><tr><th class="time-header">Hora</th>';
    daysToShow.forEach((d) => {
      const dayIdx = d === 7 ? 0 : d;
      const isDayActive = activeDays.has(d);
      tableHtml += `
        <th class="${isDayActive ? 'day-has-classes' : ''}">
          <span class="day-label">${daysMap[dayIdx]}</span>
          ${isDayActive ? '<span class="day-active-dot" title="Taller programado"></span>' : ''}
        </th>
      `;
    });
    tableHtml += '</tr></thead><tbody>';

    for (let h = renderStartHour; h < renderEndHour; h++) {
      tableHtml += `<tr><td class="time-cell">${h}:00</td>`;
      daysToShow.forEach((d) => {
        tableHtml += `<td id="cal-${d}-${h}"></td>`;
      });
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody></table></div>';
    if (calendarArea) calendarArea.innerHTML = tableHtml;

    // 4. Llenar matriz y detectar cruces
    let matrix = Array(8)
      .fill(null)
      .map(() =>
        Array(24)
          .fill(null)
          .map(() => []),
      );

    let overlappingIds = new Set();

    selectedCourseIds.forEach((id) => {
      const course = localCoursesCache.find((c) => c.id === id);
      if (course && course.parsedTime) {
        course.parsedTime.forEach((slot) => {
          const startH = Math.floor(slot.start);
          const endH = Math.floor(slot.end);
          slot.days.forEach((day) => {
            let dIdx = day === 0 ? 7 : day;
            for (let h = startH; h < endH; h++) {
              if (h >= 0 && h < 24) {
                matrix[dIdx][h].push(course);
              }
            }
          });
        });
      }
    });

    // 5. Pintar celdas visibles
    daysToShow.forEach((d) => {
      for (let h = renderStartHour; h < renderEndHour; h++) {
        const cell = document.getElementById(`cal-${d}-${h}`);
        if (cell) {
          const coursesHere = matrix[d][h];
          if (coursesHere.length === 1) {
            cell.classList.add("slot-active");
            const disc = getCourseDiscipline(coursesHere[0].name);
            cell.innerHTML = `
              <div class="calendar-event" title="${coursesHere[0].name} (${coursesHere[0].schedule})">
                <i class="${disc.icon}"></i>
                <span class="cal-event-name">${coursesHere[0].name}</span>
              </div>
            `;
          } else if (coursesHere.length > 1) {
            cell.classList.add("slot-conflict");
            const names = coursesHere.map((c) => c.name);
            cell.innerHTML = `
              <div class="calendar-event conflict-text" title="Cruce de horario: ${names.join(', ')}">
                <i class="fas fa-exclamation-triangle"></i>
                <span class="cal-event-name">Cruce:<br>${names.join("<br>")}</span>
              </div>
            `;
            hasConflict = true;
            coursesHere.forEach((c) => overlappingIds.add(c.id));
          } else {
            cell.innerHTML = "";
          }
        }
      }
    });

    // 6. Sincronizar tarjetas de talleres
    document.querySelectorAll(".course-card").forEach((card) => {
      const cardId = card.dataset.id;
      const isSelected = selectedCourseIds.has(cardId);
      const checkIndicator = card.querySelector(".course-check-indicator");

      if (isSelected) {
        card.classList.add("selected");
        if (checkIndicator) {
          checkIndicator.classList.add("checked");
          checkIndicator.innerHTML = '<i class="fas fa-check"></i>';
        }
      } else {
        card.classList.remove("selected");
        if (checkIndicator) {
          checkIndicator.classList.remove("checked");
          checkIndicator.innerHTML = '<i class="far fa-circle"></i>';
        }
      }

      if (overlappingIds.has(cardId)) {
        card.classList.add("conflict-card");
      } else {
        card.classList.remove("conflict-card");
      }
    });

    // 7. Calcular total y renderizar Resumen Inferior (Selected Summary Area)
    let totalSoles = 0;
    let selectedCoursesList = [];
    selectedCourseIds.forEach((id) => {
      const course = localCoursesCache.find((c) => c.id === id);
      if (course) {
        selectedCoursesList.push(course);
        totalSoles += costMap[id] || 0;
      }
    });

    if (summaryArea) {
      let summaryHtml = `
        <div class="selected-summary-header">
          <h4><i class="fas fa-clipboard-check text-primary"></i> Talleres en tu Lista (${selectedCourseIds.size})</h4>
          <span class="selected-summary-total">${totalSoles > 0 ? `Total: S/ ${totalSoles.toFixed(2)}` : 'Inscripción Gratuita'}</span>
        </div>
        <div class="selected-chips-grid">
      `;

      selectedCoursesList.forEach((course) => {
        const disc = getCourseDiscipline(course.name);
        const price = costMap[course.id] || 0;
        const priceLabel = price > 0 ? `S/ ${price.toFixed(2)}` : 'GRATIS';
        const isConflict = overlappingIds.has(course.id);

        summaryHtml += `
          <div class="selected-course-chip ${isConflict ? 'chip-conflict' : ''}" data-id="${course.id}">
            <div class="chip-avatar ${disc.colorClass}">
              <i class="${disc.icon}"></i>
            </div>
            <div class="chip-info">
              <span class="chip-title">${course.name}</span>
              <span class="chip-schedule"><i class="far fa-clock"></i> ${course.schedule}</span>
            </div>
            <span class="chip-price">${priceLabel}</span>
            <button type="button" class="chip-remove-btn" data-id="${course.id}" title="Quitar este taller">
              <i class="fas fa-times"></i>
            </button>
          </div>
        `;
      });

      summaryHtml += `</div>`;
      summaryArea.innerHTML = summaryHtml;

      // Event listeners para los botones de quitar chip
      summaryArea.querySelectorAll(".chip-remove-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const removeId = btn.dataset.id;
          selectedCourseIds.delete(removeId);
          checkConflictsAndDrawCalendar();
        });
      });
    }

    // 8. Actualizar Botón de Pago y Alerta de Cruce
    if (hasConflict) {
      if (conflictAlert) conflictAlert.classList.remove("hidden");
      if (btnToPay) {
        btnToPay.disabled = true;
        btnToPay.innerHTML = '<i class="fas fa-exclamation-triangle"></i> ¡Cruce de Horario Detectado!';
      }
    } else {
      if (conflictAlert) conflictAlert.classList.add("hidden");
      if (btnToPay) {
        btnToPay.disabled = false;
        if (totalSoles > 0) {
          btnToPay.innerHTML = `Continuar al Pago Seguro (S/ ${totalSoles.toFixed(2)}) <i class="fas fa-arrow-right"></i>`;
        } else {
          btnToPay.innerHTML = `Continuar con Inscripción Gratuita <i class="fas fa-arrow-right"></i>`;
        }
      }
    }
  }

  // --- RENDERIZADO SIMÉTRICO Y ORDENADO DE TARJETAS DE TALLERES ---
  function renderCourses(mesesEdad) {
    if (!coursesContainer) return;
    coursesContainer.innerHTML = "";
    selectedCourseIds.clear();
    if (btnToPay) btnToPay.disabled = true;

    renderEmptyCalendar();

    const disponibles = localCoursesCache.filter(
      (c) => mesesEdad >= c.minAge && mesesEdad <= c.maxAge,
    );

    // Actualizar contador del filtro general
    const countAllEl = document.getElementById("cat-count-all");
    if (countAllEl) countAllEl.textContent = disponibles.length;

    // Resetear botones de filtro de categorías a 'all'
    document.querySelectorAll(".course-filter-btn").forEach((btn) => {
      if (btn.dataset.catFilter === "all") btn.classList.add("active");
      else btn.classList.remove("active");
    });

    if (disponibles.length === 0) {
      coursesContainer.innerHTML =
        '<div class="no-courses-alert"><i class="fas fa-exclamation-circle"></i> No se encontraron talleres para esta edad (Por favor verifique su fecha de nacimiento).</div>';
      return;
    }

    disponibles.forEach((course) => {
      const isFull = course.enrolled >= course.capacity;
      const availableSpaces = Math.max(0, course.capacity - course.enrolled);
      const isSelected = selectedCourseIds.has(course.id);
      const discipline = getCourseDiscipline(course.name);
      const scheduleInfo = formatScheduleDisplay(course.schedule);

      const price = costMap[course.id] || 0;
      const priceText = price > 0 ? `S/ ${price.toFixed(2)}` : "GRATIS";

      const pctEnrolled = Math.min(100, Math.round((course.enrolled / course.capacity) * 100));
      let capacityStatusClass = "status-plenty";
      let capacityColorClass = "bar-green";
      let capacityIcon = "fas fa-check-circle";
      if (isFull) {
        capacityStatusClass = "status-full";
        capacityColorClass = "bar-red";
        capacityIcon = "fas fa-ban";
      } else if (availableSpaces <= 5) {
        capacityStatusClass = "status-low";
        capacityColorClass = "bar-amber";
        capacityIcon = "fas fa-exclamation-triangle";
      }

      const card = document.createElement("div");
      card.className = `course-card ${isFull ? "locked" : ""} ${isSelected ? "selected" : ""}`;
      card.dataset.id = course.id;
      card.dataset.category = discipline.filterCat;

      card.innerHTML = `
        <div class="course-card-top">
          <div class="course-avatar-box" style="background: ${discipline.gradientBg};">
            <i class="${discipline.icon}"></i>
          </div>

          <div class="course-title-group">
            <div class="course-category-strip">
              <span class="course-category-tag ${discipline.colorClass}">
                <i class="${discipline.catIcon}"></i> ${discipline.category}
              </span>
              <span class="course-badge ${isFull ? 'badge-full' : 'badge-available'}">
                ${isFull ? '<i class="fas fa-times-circle"></i> Agotado' : '<i class="fas fa-check-circle"></i> Disponible'}
              </span>
            </div>
            <h3 class="course-title">${course.name}</h3>
          </div>

          <div class="course-check-indicator ${isSelected ? 'checked' : ''}">
            <i class="${isSelected ? 'fas fa-check' : 'far fa-circle'}"></i>
          </div>
        </div>

        <div class="course-specs-grid">
          <div class="spec-block spec-schedule">
            <div class="spec-label">
              <i class="far fa-calendar-alt"></i> DIAS Y HORARIO
            </div>
            <div class="spec-content">
              <span class="spec-days-pill">${scheduleInfo.days}</span>
              ${scheduleInfo.hours ? `<span class="spec-time-pill"><i class="far fa-clock"></i> ${scheduleInfo.hours}</span>` : ''}
            </div>
          </div>
          <div class="spec-block spec-age">
            <div class="spec-label">
              <i class="fas fa-user-graduate"></i> EDAD REQUERIDA
            </div>
            <div class="spec-content">
              <span class="spec-age-pill"><i class="fas fa-id-card"></i> ${course.ageLabel}</span>
            </div>
          </div>
        </div>

        <div class="course-card-footer">
          <div class="course-price-box">
            <span class="price-mini-label">Inversión:</span>
            <span class="course-price-tag ${price === 0 ? 'price-free' : 'price-paid'}">${priceText}</span>
          </div>

          <div class="capacity-mini-box">
            <div class="capacity-meta-row">
              <span class="capacity-status ${capacityStatusClass}">
                <i class="${capacityIcon}"></i> ${isFull ? "Sin vacantes" : `${availableSpaces} cupos`}
              </span>
              <span class="capacity-ratio">${course.enrolled}/${course.capacity}</span>
            </div>
            <div class="capacity-bar-track">
              <div class="capacity-bar-fill ${capacityColorClass}" style="width: ${pctEnrolled}%;"></div>
            </div>
          </div>
        </div>
      `;

      if (!isFull) {
        card.addEventListener("click", () => {
          if (selectedCourseIds.has(course.id)) {
            selectedCourseIds.delete(course.id);
          } else {
            selectedCourseIds.add(course.id);
          }
          checkConflictsAndDrawCalendar();
        });
      }

      coursesContainer.appendChild(card);
    });

    // Animar las tarjetas escalonadamente con Motion Division
    if (window.MotionEffects) {
      window.MotionEffects.animateStagger('.course-card');
    }
  }

  // --- FLUJO DE PANTALLAS ---

  if (btnContinue) {
    btnContinue.addEventListener("click", async () => {
      // 1. Validar selects personalizados modernos
      const isCustomSelectValid = window.CustomSelect ? window.CustomSelect.validate(form) : true;
      if (!isCustomSelectValid) {
        return;
      }

      // 1.1 Validación de correspondencia estricta de DNI (8 dígitos) y Teléfono (9 dígitos)
      const dniInputs = [document.getElementById("dni"), document.getElementById("dniNino"), document.getElementById("dniApoderado")].filter(Boolean);
      for (const input of dniInputs) {
        const val = input.value.trim();
        if (input.required && (!/^\d{8}$/.test(val))) {
          input.setCustomValidity("El DNI debe contener exactamente 8 dígitos numéricos.");
          input.reportValidity();
          input.focus();
          return;
        } else {
          input.setCustomValidity("");
        }
      }

      const telInputs = [document.getElementById("telefono"), document.getElementById("celular"), document.getElementById("telefonoApoderado")].filter(Boolean);
      for (const input of telInputs) {
        const val = input.value.trim();
        if (input.required && (!/^\d{9}$/.test(val))) {
          input.setCustomValidity("El número de celular debe contener exactamente 9 dígitos.");
          input.reportValidity();
          input.focus();
          return;
        } else {
          input.setCustomValidity("");
        }
      }

      // 1.2 Detección activa de inyecciones (Scripts / SQLi) en casillas de texto
      const formTextInputs = form.querySelectorAll('input[type="text"], input[type="email"], textarea');
      for (const input of formTextInputs) {
        const val = input.value || "";
        if (window._isMaliciousInput && window._isMaliciousInput(val)) {
          input.setCustomValidity("Acceso denegado: Se detectó un intento de inyección o caracteres no permitidos.");
          input.reportValidity();
          input.focus();
          return;
        } else {
          input.setCustomValidity("");
        }
      }

      // 2. Validar campos nativos estándar y checkboxes legales
      if (form.checkValidity()) {
        const elNino = document.getElementById("fechaNacimientoNino");
        const elAdulto = document.getElementById("fechaNacimiento");

        // Siempre priorizar la fecha del niño si la página es la de Menor
        const fecha = elNino ? elNino.value : elAdulto.value;
        if (!fecha) return;

        const meses = getEdadEnMeses(fecha);
        ageDisplay.textContent = formatMesesToEspanol(meses);

        localCoursesCache = await fetchCourses();

        // Cambiar a paso Taller
        stepForm.classList.add("hidden");
        stepTaller.classList.remove("hidden");
        updateStepProgressBar(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        renderCourses(meses);
      } else {
        form.reportValidity();
      }
    });
  }

  if (btnBackTaller) {
    btnBackTaller.addEventListener("click", () => {
      stepTaller.classList.add("hidden");
      stepForm.classList.remove("hidden");
      updateStepProgressBar(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  if (btnToPay) {
    btnToPay.addEventListener("click", async () => {
      // Generar Voucher y Sumar Precios
      const voucherNames = document.getElementById("voucher-taller-name");
      const voucherSchedules = document.getElementById(
        "voucher-taller-schedule",
      );
      const voucherPriceTotal = document.getElementById("voucher-taller-price");

      const miniNames = document.getElementById("mini-taller-name");
      const miniPrice = document.getElementById("mini-taller-price");

      let totalSoles = 0;
      let namesList = [];
      let schedulesList = [];

      selectedCourseIds.forEach((id) => {
        const course = localCoursesCache.find((c) => c.id === id);
        if (course) {
          namesList.push("• " + course.name);
          schedulesList.push("• " + course.schedule);
          totalSoles += costMap[id] || 0;
        }
      });

      if (voucherNames) voucherNames.innerHTML = namesList.join("<br>");
      if (voucherSchedules)
        voucherSchedules.innerHTML = schedulesList.join("<br>");
      if (miniNames) miniNames.innerHTML = namesList.join("<br>");

      const paymentFields = document.getElementById("payment-fields");
      const freeMessage = document.getElementById("free-message");
      const pagoInstrucciones = document.getElementById("pago-instrucciones");
      const btnSubmit = document.getElementById("btn-submit");
      const izipayFormContainer = document.getElementById("my-izipay-form");
      const izipayLoader = document.getElementById("izipay-loader");

      const paymentFormCard = document.getElementById("payment-form-card");
      const voucherCard = document.getElementById("voucher-card");

      if (totalSoles === 0) {
        if (paymentFormCard) paymentFormCard.style.display = "block"; // Mostrar siempre, el contenido interno cambia
        if (voucherCard) {
          voucherCard.style.margin = "0 auto";
          voucherCard.style.maxWidth = "500px";
        }

        if (paymentFields) paymentFields.classList.add("hidden");
        if (freeMessage) freeMessage.classList.remove("hidden");
        if (pagoInstrucciones) pagoInstrucciones.classList.add("hidden");
        if (voucherPriceTotal) voucherPriceTotal.textContent = "GRATIS";
        if (miniPrice) miniPrice.textContent = "GRATIS";
        if (btnSubmit) {
          btnSubmit.classList.remove("hidden");
          btnSubmit.textContent = "Confirmar Inscripción";
        }
        stepTaller.classList.add("hidden");
        stepPayment.classList.remove("hidden");
        updateStepProgressBar(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        if (paymentFormCard) paymentFormCard.style.display = "block"; // Mostrar bloque derecho
        if (voucherCard) {
          voucherCard.style.margin = "0";
          voucherCard.style.maxWidth = "none";
        }

        if (voucherPriceTotal)
          voucherPriceTotal.textContent = "S/ " + totalSoles.toFixed(2);
        if (miniPrice) miniPrice.textContent = "S/ " + totalSoles.toFixed(2);
        if (paymentFields) paymentFields.classList.remove("hidden");
        if (freeMessage) freeMessage.classList.add("hidden");
        if (pagoInstrucciones) pagoInstrucciones.classList.remove("hidden");

        // Ocultar nuestro boton de pago porque Izipay pone el suyo
        if (btnSubmit) btnSubmit.classList.add("hidden");

        // Mostrar cargador
        if (izipayLoader) izipayLoader.style.display = "block";
        if (izipayFormContainer) izipayFormContainer.style.display = "none";

        // Realizar peticion a Node para agarrar token
        btnToPay.disabled = true;
        btnToPay.textContent = "Conectando al banco...";

        const arrIds = Array.from(selectedCourseIds);
        const formDataObj = Object.fromEntries(new FormData(form));

        try {
          // ==========================================
          // Usando Proxy Inverso de NGINX: Se envía nativamente a nuestra nueva ruta
          // ==========================================
          const NODE_SERVER_URL = "/pagar";
          
          const response = await fetch(NODE_SERVER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              amount: totalSoles,
              userData: formDataObj,
              talleres: arrIds,
              talleresNames: arrIds,
            }),
          });
          const result = await response.json();

          if (result.success && result.token) {
            // Ya no usamos KR SMART FORM, usamos #izi-container-pay-form
            const iziContainer = document.getElementById("izi-container-pay-form");
            if (izipayLoader) izipayLoader.style.display = "none";
            if (iziContainer) iziContainer.style.display = "block";

            stepTaller.classList.add("hidden");
            stepPayment.classList.remove("hidden");
            updateStepProgressBar(3);
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // ✅ Cargar Izipay como popup (flujo original que funciona)
            if (window.Izipay) {
              const isAdulto = document.title.toLowerCase().includes("adulto");
              const userDNI       = isAdulto ? formDataObj.dni       : (formDataObj.dniNino       || formDataObj.dni);
              const userNombres   = isAdulto ? formDataObj.nombres   : (formDataObj.nombresNino   || formDataObj.nombres);
              const userApellidos = isAdulto ? formDataObj.apellidos : (formDataObj.apellidosNino || formDataObj.apellidos);

              const checkout = new window.Izipay({
                config: {
                  transactionId: result.transactionId,
                  action: "pay",
                  merchantCode: "4004353",
                  order: {
                    orderNumber: result.orderId,
                    currency: "PEN",
                    amount: result.amountFormat,
                    payMethod: "all",
                    processType: "AT",
                    merchantBuyerId: "CUST" + Date.now(),
                    dateTimeTransaction: (Date.now() * 1000).toString()
                  },
                  billing: {
                    firstName:    userNombres   || "Usuario",
                    lastName:     userApellidos || "Taller",
                    email:        formDataObj.correo  || "test@test.com",
                    phoneNumber:  "999999999",
                    documentType: "DNI",
                    document:     userDNI || "00000000",
                    street:       formDataObj.avenida || "Lima",
                    city: "Lima", state: "Lima", country: "PE", postalCode: "15000"
                  },
                  render: { typeForm: "pop-up" },
                  urlIPN: window.location.hostname === "localhost"
                    ? "https://TU-URL-DE-NGROK.ngrok-free.app/izipay-ipn"
                    : "https://goberna.pe/izipay-ipn"
                }
              });

              const callbackResponsePayment = async (response) => {
                console.log("Respuesta Izipay:", response);
                if (response && response.code === "00") {
                  const guardado = await registerCourses(Array.from(selectedCourseIds), totalSoles);
                  if (guardado) {
                    localStorage.setItem('ticketData', JSON.stringify({
                      names: namesList,
                      schedules: schedulesList,
                      total: "S/ " + totalSoles.toFixed(2)
                    }));
                    window.location.href = "ticket.html";
                  } else {
                    alert("Pago exitoso pero error al inscribir. Contáctenos.");
                  }
                } else if (response && response.code === "021") {
                  console.log("Pago cancelado por el usuario.");
                } else if (response && response.code === "03") {
                  alert("Pago pendiente (Código 03). Completa el pago en tu app (Yape/Plin/Banca).");
                } else {
                  alert("Transacción rechazada (Code: " + (response?.code || "N/A") + "): " + (response?.message || "Error"));
                }
              };

              try {
                checkout.LoadForm({
                  authorization: result.token,
                  keyRSA: result.publicKeyRSA,
                  callbackResponse: callbackResponsePayment
                });
              } catch (e) {
                console.error("Error al cargar Izipay:", e);
                alert("No se pudo cargar la pasarela de pago.");
              }

            } else {
              alert("La librería de Izipay no está cargada. Recarga la página.");
            }
          } else {
            alert("Error creando la orden de Izipay: " + (result.error || ""));
          }
        } catch (error) {
          alert("No se pudo contactar al servidor local de pagos. Asegúrate de ejecutar 'node server.js' en la consola y dejarlo abierto: " + error.message);
        } finally {
          btnToPay.disabled = false;
          btnToPay.textContent = "Procesar Pago";
        }
      }
    });
  }

  if (btnBackPayment) {
    btnBackPayment.addEventListener("click", () => {
      stepPayment.classList.add("hidden");
      stepTaller.classList.remove("hidden");
      updateStepProgressBar(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Form submit final (Para GRATIS o fallback)
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      // Blindaje de seguridad previo al despacho
      const formTextInputs = form.querySelectorAll('input[type="text"], input[type="email"], textarea');
      for (const input of formTextInputs) {
        const val = input.value || "";
        if (window._isMaliciousInput && window._isMaliciousInput(val)) {
          input.setCustomValidity("Acceso denegado: Se detectó un intento de inyección o caracteres no permitidos.");
          input.reportValidity();
          input.focus();
          return;
        }
      }

      if (selectedCourseIds.size > 0 && !hasConflict) {
        btnSubmitFinal.disabled = true;
        btnSubmitFinal.textContent = "Procesando...";

        const arrIds = Array.from(selectedCourseIds);
        const success = await registerCourses(arrIds, 0); // Para gratis, enviamos 0

        if (success) {
          let localNames = [];
          let localSchedules = [];
          arrIds.forEach((id) => {
            const c = localCoursesCache.find((x) => x.id === id);
            if (c) {
               localNames.push("• " + c.name);
               localSchedules.push("• " + c.schedule);
            }
          });
          localStorage.setItem('ticketData', JSON.stringify({
            names: localNames,
            schedules: localSchedules,
            total: "GRATIS"
          }));
          window.location.href = "ticket.html";
        } else {
          alert("Lo sentimos, ocurrió un error y no pudimos procesarlo.");
          btnSubmitFinal.disabled = false;
          btnSubmitFinal.textContent = "Confirmar Inscripción";

          stepPayment.classList.add("hidden");
          stepTaller.classList.remove("hidden");

          localCoursesCache = await fetchCourses();
          const elNino = document.getElementById("fechaNacimientoNino");
          const elAdulto = document.getElementById("fechaNacimiento");
          const fechaCorrecta = elNino ? elNino.value : elAdulto.value;
          renderCourses(getEdadEnMeses(fechaCorrecta));
        }
      }
    });
  }
});
