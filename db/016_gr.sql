-- =====================================================================
-- Arquivo: db/016_gr.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: Gerenciamento de Risco (GR): tabela carga_gr (1:1 com cargas), com o
--   cadastro no ATUA e no AppRTC (sim/não, data e hora) e o status da carga no GR.
-- Pode ser executado mais de uma vez. Rodar depois do 015, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- Data e hora só existem quando a resposta é "Sim" (igual a src/routes/cargas.js).
CREATE TABLE IF NOT EXISTS carga_gr (
    carga_id            BIGINT PRIMARY KEY REFERENCES cargas (id) ON DELETE CASCADE,
    cadastro_atua       BOOLEAN       NOT NULL,
    cadastro_atua_em    TIMESTAMPTZ,
    cadastro_apprtc     BOOLEAN       NOT NULL,
    cadastro_apprtc_em  TIMESTAMPTZ,
    status_gr           VARCHAR(30)   NOT NULL,
    atualizado_por      BIGINT        REFERENCES usuarios (id),
    atualizado_em       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_gr_atua_em   CHECK (cadastro_atua = (cadastro_atua_em IS NOT NULL)),
    CONSTRAINT ck_gr_apprtc_em CHECK (cadastro_apprtc = (cadastro_apprtc_em IS NOT NULL)),
    CONSTRAINT ck_gr_status    CHECK (status_gr IN ('Aguardando documento', 'Aprovado', 'Reprovado', 'Liberado'))
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON carga_gr TO kanban_app;
    END IF;
END
$$;

COMMIT;
