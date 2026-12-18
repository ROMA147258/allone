/**
 * MODAL LEGAL Y DE TRANSPARENCIA (Ley N° 29733)
 */

window.abrirModalLegal = function (tipo = "terminos") {
  let modal = document.getElementById("legal-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "legal-modal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-legal-titulo">
        <div class="modal-header">
          <h3 id="modal-legal-titulo" style="font-family:var(--f-display);font-size:20px;font-weight:700;text-transform:uppercase;color:var(--texto);">Centro Legal y Transparencia</h3>
          <button class="modal-close-btn" onclick="cerrarModalLegal()" aria-label="Cerrar modal">&times;</button>
        </div>
        <div class="modal-body" id="modal-legal-cuerpo">
          <!-- Dinámico -->
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) cerrarModalLegal();
    });
  }

  const cuerpo = document.getElementById("modal-legal-cuerpo");
  const titulo = document.getElementById("modal-legal-titulo");

  if (tipo === "terminos") {
    titulo.innerText = "Términos y Condiciones del Servicio";
    cuerpo.innerHTML = `
      <h4>1. Ámbito de Aplicación</h4>
      <p>El presente servicio regula la reserva y uso temporal de las instalaciones deportivas del complejo deportivo.</p>
      
      <h4>2. Reglas de Reserva y Pagos</h4>
      <p>Las reservas se realizan con anticipación sujeta a disponibilidad de horarios (08:00 a 23:00 hrs). Al seleccionar un horario se genera un bloqueo temporal (HOLD) de 10 minutos para concretar el abono a través de la pasarela segura.</p>
      
      <h4>3. Política de Asistencia y Tolerancia</h4>
      <p>El solicitante debe presentarse portando su Documento Nacional de Identidad (DNI) físico o digital. La tolerancia máxima de inicio es de 15 minutos.</p>
      
      <h4>4. Cuidado de las Instalaciones</h4>
      <p>Queda prohibido el ingreso con calzado no reglamentario (chimpunes con toperoles de metal en césped sintético), bebidas alcohólicas o sustancias prohibidas.</p>
    `;
  } else {
    titulo.innerText = "Política de Privacidad y Protección de Datos (Ley N° 29733)";
    cuerpo.innerHTML = `
      <h4>1. Tratamiento de Datos Personales</h4>
      <p>En conformidad con la Ley N° 29733 (Ley de Protección de Datos Personales de la República del Perú), los datos consignados (DNI, nombres, correo electrónico y celular) serán almacenados en el banco de datos de gestión de usuarios del complejo deportivo.</p>
      
      <h4>2. Finalidad Exclusiva</h4>
      <p>La información recopilada tiene como fin exclusivo la autenticación, emisión de comprobantes, control de reservas y contacto para la prestación del servicio deportivo.</p>
      
      <h4>3. Derechos ARCO</h4>
      <p>El titular de los datos puede ejercer en cualquier momento sus derechos de Acceso, Rectificación, Cancelación y Oposición dirigiéndose a la administración o al correo oficial de atención al usuario.</p>
    `;
  }

  modal.classList.add("open");
};

window.cerrarModalLegal = function () {
  const modal = document.getElementById("legal-modal");
  if (modal) modal.classList.remove("open");
};

