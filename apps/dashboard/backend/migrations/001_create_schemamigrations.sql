-- ============================================================
-- MIGRACIÓN 001: CONTROL DE VERSIONES IDEMPOTENTE (schemamigrations)
-- Blueprint Maestro: Sección 3.5
-- ============================================================

CREATE TABLE IF NOT EXISTS schemamigrations (
    id SERIAL PRIMARY KEY,
    version VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Inserción idempotente del registro de inicialización
INSERT INTO schemamigrations (version, description)
VALUES ('001_create_schemamigrations', 'Creación de tabla maestra de control de versiones de esquema')
ON CONFLICT (version) DO NOTHING;
