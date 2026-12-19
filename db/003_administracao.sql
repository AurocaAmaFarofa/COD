-- =====================================================================
-- Arquivo: db/003_administracao.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: página de administração.
--   - papel de administrador (usuarios.papel)
--   - auditoria com entidade alvo e imutável (ninguém altera ou apaga um log)
-- Pode ser executado mais de uma vez. Rodar depois do 002.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- PAPEL: 'usuario' (padrão) ou 'admin'. Só muda pelo banco ou por outro admin.
-- ---------------------------------------------------------------------
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS papel VARCHAR(20) NOT NULL DEFAULT 'usuario';

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS ck_usuarios_papel;
ALTER TABLE usuarios ADD CONSTRAINT ck_usuarios_papel CHECK (papel IN ('usuario', 'admin'));

-- Primeiro administrador. Depois disso, outros admins são criados pela própria tela.
UPDATE usuarios SET papel = 'admin' WHERE email = 'aurickdutraa@gmail.com';

-- ---------------------------------------------------------------------
-- AUDITORIA: alvo da ação (entidade + entidade_id) para filtrar "o que aconteceu com X".
-- ---------------------------------------------------------------------
ALTER TABLE auditoria ADD COLUMN IF NOT EXISTS entidade    VARCHAR(40);
ALTER TABLE auditoria ADD COLUMN IF NOT EXISTS entidade_id VARCHAR(80);

CREATE INDEX IF NOT EXISTS ix_auditoria_usuario   ON auditoria (usuario_id);
CREATE INDEX IF NOT EXISTS ix_auditoria_entidade  ON auditoria (entidade, entidade_id);

-- Log não se edita nem se apaga: o banco recusa UPDATE, DELETE e TRUNCATE.
CREATE OR REPLACE FUNCTION bloquear_alteracao_auditoria() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'A auditoria é somente de leitura.';
END;
$$;

DROP TRIGGER IF EXISTS trg_auditoria_imutavel ON auditoria;
CREATE TRIGGER trg_auditoria_imutavel
    BEFORE UPDATE OR DELETE ON auditoria
    FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_auditoria();

DROP TRIGGER IF EXISTS trg_auditoria_sem_truncate ON auditoria;
CREATE TRIGGER trg_auditoria_sem_truncate
    BEFORE TRUNCATE ON auditoria
    FOR EACH STATEMENT EXECUTE FUNCTION bloquear_alteracao_auditoria();

COMMIT;
