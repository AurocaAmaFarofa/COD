-- =====================================================================
-- Arquivo: db/004_seguranca.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: correções da auditoria de segurança.
--   - convite para cadastro com senha (impede que alguém crie a conta de um e-mail
--     da allowlist sem ser dono dele)
--   - versão do token de sessão (logout e mudanças de acesso invalidam sessões antigas)
-- Pode ser executado mais de uma vez. Rodar depois do 003, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- CONVITE: o cadastro com senha só é aceito com o código entregue pelo admin.
-- Guardamos apenas o hash SHA-256 do código, nunca o código em si.
-- Quem entra com Google não precisa de convite: o Google já prova o e-mail.
-- ---------------------------------------------------------------------
ALTER TABLE usuarios_permitidos ADD COLUMN IF NOT EXISTS convite_hash      CHAR(64);
ALTER TABLE usuarios_permitidos ADD COLUMN IF NOT EXISTS convite_expira_em TIMESTAMPTZ;

-- ---------------------------------------------------------------------
-- SESSÃO: o token carrega a versão; incrementar aqui derruba todas as sessões do usuário.
-- ---------------------------------------------------------------------
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS token_versao INTEGER NOT NULL DEFAULT 0;

COMMIT;
