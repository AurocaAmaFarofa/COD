-- =====================================================================
-- Arquivo: db/009_mercadoria_frete.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: cadastro de mercadorias e novos campos do Comercial:
--   - Mercadoria (obrigatória nas cargas novas)
--   - Frete empresa: "por tonelada" ou "fechada"
--   - R$ por tonelada
--   - o antigo "frete_empresa" (valor em R$) passa a se chamar frete_bruto
--   - o peso passa a ser em kg (os números atuais já eram kg)
-- Pode ser executado mais de uma vez. Rodar depois do 008, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- MERCADORIAS: só o nome, sempre em maiúsculas e sem repetir.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mercadorias (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome          VARCHAR(150) NOT NULL,
    ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_mercadorias_nome CHECK (btrim(nome) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_mercadorias_nome ON mercadorias (lower(nome));

-- ---------------------------------------------------------------------
-- CARGA_COMERCIAL
-- ---------------------------------------------------------------------
-- Valor do frete em R$: era "frete_empresa", agora é "Frete bruto".
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name = 'carga_comercial' AND column_name = 'frete_empresa') THEN
        ALTER TABLE carga_comercial RENAME COLUMN frete_empresa TO frete_bruto;
    END IF;
END
$$;

ALTER TABLE carga_comercial ADD COLUMN IF NOT EXISTS mercadoria_id  BIGINT REFERENCES mercadorias (id);
ALTER TABLE carga_comercial ADD COLUMN IF NOT EXISTS frete_tipo     VARCHAR(20);
ALTER TABLE carga_comercial ADD COLUMN IF NOT EXISTS valor_tonelada NUMERIC(14,2);

-- Cargas que já existem eram de valor fechado.
UPDATE carga_comercial SET frete_tipo = 'fechada' WHERE frete_tipo IS NULL;

ALTER TABLE carga_comercial DROP CONSTRAINT IF EXISTS ck_frete_tipo;
ALTER TABLE carga_comercial ADD CONSTRAINT ck_frete_tipo CHECK (frete_tipo IN ('por tonelada', 'fechada'));
ALTER TABLE carga_comercial DROP CONSTRAINT IF EXISTS ck_valor_tonelada;
ALTER TABLE carga_comercial ADD CONSTRAINT ck_valor_tonelada CHECK (valor_tonelada IS NULL OR valor_tonelada >= 0);

CREATE INDEX IF NOT EXISTS ix_carga_comercial_mercadoria ON carga_comercial (mercadoria_id);

COMMENT ON COLUMN carga_comercial.peso IS 'Peso da carga em kg';

-- Registro de canceladas: mesmo nome do valor.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name = 'cargas_canceladas' AND column_name = 'frete_empresa') THEN
        ALTER TABLE cargas_canceladas RENAME COLUMN frete_empresa TO frete_bruto;
    END IF;
END
$$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON mercadorias TO kanban_app;
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kanban_app;
    END IF;
END
$$;

COMMIT;
