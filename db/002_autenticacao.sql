-- =====================================================================
-- Arquivo: db/002_autenticacao.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: login por e-mail/senha e Google (RF15, RF17, RF18, RF19).
--   - allowlist de e-mails que podem criar conta e entrar
--   - conta pode existir só com Google (sem senha)
--   - tabela de auditoria
-- Pode ser executado mais de uma vez. Rodar depois do 001.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- USUÁRIOS: suporte a Google
-- ---------------------------------------------------------------------
-- Conta criada pelo Google não tem senha.
ALTER TABLE usuarios ALTER COLUMN senha_hash DROP NOT NULL;

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS google_sub VARCHAR(255);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto_url   TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_google_sub
    ON usuarios (google_sub) WHERE google_sub IS NOT NULL;

-- ---------------------------------------------------------------------
-- ALLOWLIST: só estes e-mails podem criar conta ou entrar.
-- "modulos" = códigos (tabela modulos) concedidos ao criar a conta.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios_permitidos (
    email     VARCHAR(255) PRIMARY KEY,
    modulos   VARCHAR(30)[] NOT NULL DEFAULT '{}',
    criado_em TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_permitidos_email_minusculo CHECK (email = lower(email))
);

-- Acesso a todos os módulos (inclusive os ainda desligados).
INSERT INTO usuarios_permitidos (email, modulos) VALUES
    ('aurickdutraa@gmail.com',
     ARRAY['COMERCIAL', 'CONTRATACAO', 'GR', 'EMBARQUE', 'DOCUMENTAL'])
ON CONFLICT (email) DO UPDATE SET modulos = EXCLUDED.modulos;

-- Se a conta já existir, garante o vínculo com todos os módulos.
INSERT INTO usuario_modulo (usuario_id, modulo_id)
SELECT u.id, m.id
  FROM usuarios u
  JOIN usuarios_permitidos p ON p.email = u.email
  JOIN modulos m ON m.codigo = ANY (p.modulos)
ON CONFLICT (usuario_id, modulo_id) DO UPDATE SET ativo = TRUE;

-- ---------------------------------------------------------------------
-- AUDITORIA (RF19)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auditoria (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evento     VARCHAR(40)  NOT NULL,   -- login_ok, login_negado, bloqueio, cadastro, logout...
    usuario_id BIGINT       REFERENCES usuarios (id) ON DELETE SET NULL,
    email      VARCHAR(255),
    ip         VARCHAR(64),
    detalhes   JSONB,
    criado_em  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_auditoria_evento    ON auditoria (evento);
CREATE INDEX IF NOT EXISTS ix_auditoria_criado_em ON auditoria (criado_em);

COMMIT;
