/**
 * MONTAJE DE APLICACIÓN EXPRESS Y MIDDLEWARES
 */

const express = require("express");
const cors = require("cors");
const path = require("path");
const { securityHeaders, rateLimiter } = require("./core/middlewares/security.middleware");
const { errorHandler } = require("./core/middlewares/errorHandler");
const { pagosRoutes } = require("./modules/pagos/pagos.routes");
const { reservasRoutes } = require("./modules/reservas/reservas.routes");

const app = express();

// Middlewares base
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cabeceras de seguridad estilo Helmet
app.use(securityHeaders);

// CORS
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "transactionId"]
  })
);

// Rate limiter global (300 req/min)
app.use(rateLimiter({ windowMs: 60000, max: 300 }));

// Servir frontend desacoplado como raíz estática
const frontendDir = path.join(__dirname, "../../frontend");
app.use(express.static(frontendDir));

// Alias y fallbacks de compatibilidad retroactiva directa
app.get("/favicon.ico", (req, res) => res.sendFile(path.join(frontendDir, "favicon.svg")));
app.get("/app.js", (req, res) => res.sendFile(path.join(frontendDir, "src/app.js")));
app.get("/theme.js", (req, res) => res.sendFile(path.join(frontendDir, "src/theme.js")));
app.get("/admin.js", (req, res) => res.sendFile(path.join(frontendDir, "src/admin.js")));
app.get("/login.js", (req, res) => res.sendFile(path.join(frontendDir, "src/login.js")));
app.get("/estilos.css", (req, res) => res.sendFile(path.join(frontendDir, "css/estilos.css")));
app.get(["/admin", "/admin/"], (req, res) => res.redirect("/?admin=1"));

// Montaje de rutas por dominio (Vertical Slices)
app.use("/", pagosRoutes);
app.use("/api", reservasRoutes);

// Manejo centralizado de errores
app.use(errorHandler);

module.exports = { app };
