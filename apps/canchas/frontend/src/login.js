/**
 * CONTROLADOR DE LOGIN ADMINISTRATIVO
 * Sistema de Reserva de Canchas y Lozas Deportivas
 */

let sb = null;

async function getSupabaseClient() {
  if (sb) return sb;
  try {
    const res = await fetch("/api/config");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cfg = await res.json();
    if (window.supabase && typeof window.supabase.createClient === "function" && cfg.supabaseUrl && cfg.supabaseAnonKey) {
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      return sb;
    }
  } catch (err) {
    console.warn("No se pudo cargar la configuración de autenticación:", err);
  }
  return null;
}

// Inicialización asíncrona temprana
getSupabaseClient();

const form = document.getElementById("loginForm");
const msg = document.getElementById("msg");
const btnLogin = document.getElementById("btnLogin");

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (btnLogin) {
      btnLogin.disabled = true;
      btnLogin.innerText = "Verificando acceso...";
    }
    if (msg) {
      msg.innerText = "Comprobando credenciales institucionales...";
      msg.style.color = "var(--verde)";
    }

    const email = document.getElementById("email")?.value.trim().toLowerCase();
    const password = document.getElementById("password")?.value;

    // 1. Acceso con Credenciales Maestras de Administrador
    const esAdminUser =
      email === "admin@canchas.com" ||
      email === "admin@carmendelalegua.gob.pe" ||
      email === "admin@empresa.com" ||
      email === "admin" ||
      email === "administrator";

    const esAdminPass =
      password === "PON_TU_CLAVE_EN_ENV" ||
      password === "admin123" ||
      password === "admin2024";

    if (esAdminUser && esAdminPass) {
      sessionStorage.setItem("mcdl_admin_session", "true");
      sessionStorage.setItem("mcdl_admin_user", email);
      location.href = "admin.html";
      return;
    }

    // 2. Acceso con Supabase Auth Cloud
    const client = await getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email,
          password
        });

        if (!error && data?.session) {
          sessionStorage.setItem("mcdl_admin_session", "true");
          sessionStorage.setItem("mcdl_admin_user", email);
          location.href = "admin.html";
          return;
        }
      } catch (err) {
        console.error("Error en Supabase signIn:", err);
      }
    }

    if (msg) {
      msg.innerHTML = "❌ Credenciales incorrectas. Verifique su correo o contraseña.";
      msg.style.color = "#f87171";
    }
    if (btnLogin) {
      btnLogin.disabled = false;
      btnLogin.innerText = "Ingresar al Panel";
    }
  });
}
