/**
 * MONTAJE MODULAR DE APLICACIÓN EXPRESS
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");

const { securityHeaders } = require("./core/middlewares/securityHeaders");
const { rateLimitMiddleware } = require("./core/middlewares/rateLimitMiddleware");
const { errorHandler } = require("./core/middlewares/errorHandler");

const { authRoutes } = require("./modules/auth/auth.routes");
const { talleresRoutes } = require("./modules/talleres/talleres.routes");
const { pagosRoutes } = require("./modules/pagos/pagos.routes");
const { legalRoutes } = require("./modules/legal/legal.routes");
const { PagosController } = require("./modules/pagos/pagos.controller");

const app = express();

// Middlewares defensivos globales
app.use(securityHeaders);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(rateLimitMiddleware);

// Montaje de rutas por dominio
app.use("/api/auth", authRoutes);
app.use("/api/talleres", talleresRoutes);
app.use("/api/pagos", pagosRoutes);
app.use("/api/legal", legalRoutes);

// Retrocompatibilidad para integración directa existente
app.post("/pagar", PagosController.generarToken);
app.post("/izipay-ipn", PagosController.notificacionIPN);

// Ruta directa para el panel de administración (/admin)
const frontendPath = path.resolve(__dirname, "../../frontend");
app.get(["/admin", "/admin/"], (req, res) => {
  res.sendFile(path.join(frontendPath, "admin.html"));
});

// Servicio de archivos estáticos del frontend modular
app.use(express.static(frontendPath));

// Manejador centralizado de errores
app.use(errorHandler);

module.exports = { app };

