-- =====================================================================
-- Arquivo: db/017_historico_visto.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: Histórico da carga. Guarda até quando cada usuário já viu o histórico
--   de cada carga, para o botão "Histórico" mostrar quantas novidades ele ainda não viu.
-- Pode ser executado mais de uma vez. Rodar depois do 016, como superusuário (postgres).
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS carga_historico_visto (
    usuario_id  BIGINT      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    carga_id    BIGINT      NOT NULL REFERENCES cargas (id) ON DELETE CASCADE,
    visto_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, carga_id)
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON carga_historico_visto TO kanban_app;
    END IF;
END
$$;

COMMIT;
