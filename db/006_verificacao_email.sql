-- =====================================================================
-- Arquivo: db/006_verificacao_email.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: códigos de verificação enviados por e-mail (RF17 e RF18).
--   - código para entrar depois de um bloqueio por tentativas (RF18)
--   - código para confirmar ações sensíveis do administrador (RF17)
-- Pode ser executado mais de uma vez. Rodar depois do 005, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- CÓDIGOS: guardamos só o HMAC do código (com um segredo do servidor), nunca o código.
-- Um código de 6 dígitos tem só 1 milhão de combinações: um hash simples seria
-- quebrado em segundos por quem copiasse o banco. Com HMAC, sem o segredo do .env
-- não dá para testar os códigos.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS codigos_verificacao (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email       VARCHAR(255) NOT NULL,
    finalidade  VARCHAR(30)  NOT NULL,   -- login_bloqueado, acao_sensivel
    codigo_hash CHAR(64)     NOT NULL,
    tentativas  SMALLINT     NOT NULL DEFAULT 0,
    expira_em   TIMESTAMPTZ  NOT NULL,
    usado_em    TIMESTAMPTZ,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_codigos_email_finalidade
    ON codigos_verificacao (email, finalidade, criado_em DESC);

-- ---------------------------------------------------------------------
-- USUÁRIOS: depois de um bloqueio da conta, o próximo login com senha pede código
-- por e-mail (RF18). Fica no banco para não sumir se o servidor reiniciar.
-- ---------------------------------------------------------------------
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS exige_verificacao BOOLEAN NOT NULL DEFAULT FALSE;

-- O 005 já dá acesso automático a tabelas novas; repetido aqui para quem rodou fora de ordem.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON codigos_verificacao TO kanban_app;
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kanban_app;
    END IF;
END
$$;

COMMIT;
