-- ============================================================
-- MIGRACIÓN 002: TABLAS, ÍNDICES B-TREE O(log N), ACID & RLS
-- Blueprint Maestro: Secciones 3.4, 3.6, 5.4, 5.21
-- ============================================================

-- 1. Tabla de Personal Territorial con Blindaje Anti-Race Condition
CREATE TABLE IF NOT EXISTS personal_c3 (
    id SERIAL PRIMARY KEY,
    numero_orden INT,
    sede VARCHAR(100) NOT NULL,
    area VARCHAR(150) NOT NULL,
    nombres_apellidos VARCHAR(255) NOT NULL,
    dni VARCHAR(20) NOT NULL,
    cargo VARCHAR(150) NOT NULL,
    estado VARCHAR(50) DEFAULT 'ACTIVO',
    tenant_id VARCHAR(50) DEFAULT 'MUNI_DEFAULT',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Restricción UNIQUE para garantía ACID anti-duplicidad concurrente (rechazo 23505)
    CONSTRAINT uq_personal_dni UNIQUE (dni)
);

-- 2. Indexación B-Tree de Alto Rendimiento O(log N) para evitar Table Scans
CREATE INDEX IF NOT EXISTS ix_personal_sede ON personal_c3 USING btree (sede);
CREATE INDEX IF NOT EXISTS ix_personal_area ON personal_c3 USING btree (area);
CREATE INDEX IF NOT EXISTS ix_personal_dni ON personal_c3 USING btree (dni);
CREATE INDEX IF NOT EXISTS ix_personal_created ON personal_c3 USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS ix_personal_tenant ON personal_c3 USING btree (tenant_id, estado);

-- 3. Funciones de Contexto de Sesión para Row Level Security (RLS)
CREATE OR REPLACE FUNCTION set_app_user_context(
    p_user_id TEXT,
    p_role TEXT,
    p_tenant_id TEXT DEFAULT '',
    p_org_id TEXT DEFAULT ''
) RETURNS void AS $$
BEGIN
    PERFORM set_config('app.current_user_id', COALESCE(p_user_id, ''), false);
    PERFORM set_config('app.current_user_role', COALESCE(p_role, ''), false);
    PERFORM set_config('app.current_tenant_id', COALESCE(p_tenant_id, ''), false);
    PERFORM set_config('app.current_org_id', COALESCE(p_org_id, ''), false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION clear_app_user_context() RETURNS void AS $$
BEGIN
    PERFORM set_config('app.current_user_id', '', false);
    PERFORM set_config('app.current_user_role', '', false);
    PERFORM set_config('app.current_tenant_id', '', false);
    PERFORM set_config('app.current_org_id', '', false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Registro de migración
INSERT INTO schemamigrations (version, description)
VALUES ('002_create_tables_and_indexes', 'Estructura de personal, índices B-Tree, constraints UNIQUE y funciones de contexto RLS')
ON CONFLICT (version) DO NOTHING;
