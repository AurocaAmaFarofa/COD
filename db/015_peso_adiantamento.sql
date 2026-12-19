-- =====================================================================
-- Arquivo: db/015_peso_adiantamento.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição:
--   - Comercial: "Definição do peso": peso único (o peso do Comercial vale até o fim)
--     ou pesos diferentes (a Contratação informa o peso final). Cargas que já
--     existem ficam como peso único.
--   - Contratação: o adiantamento passa a ser um percentual do valor fechado com
--     o motorista (o valor em R$ é calculado). Os valores em R$ já gravados viram
--     percentual.
-- Pode ser executado mais de uma vez. Rodar depois do 014, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- CARGA_COMERCIAL: definição do peso.
-- ---------------------------------------------------------------------
ALTER TABLE carga_comercial ADD COLUMN IF NOT EXISTS peso_tipo VARCHAR(20);
UPDATE carga_comercial SET peso_tipo = 'peso único' WHERE peso_tipo IS NULL;
ALTER TABLE carga_comercial DROP CONSTRAINT IF EXISTS ck_peso_tipo;
ALTER TABLE carga_comercial ADD CONSTRAINT ck_peso_tipo CHECK (peso_tipo IN ('peso único', 'pesos diferentes'));

-- ---------------------------------------------------------------------
-- CARGA_CONTRATACAO: adiantamento em percentual (0 a 100).
-- A coluna "peso" passa a ser o peso final (só nas cargas com pesos diferentes).
-- ---------------------------------------------------------------------
ALTER TABLE carga_contratacao ADD COLUMN IF NOT EXISTS percentual_adiantamento NUMERIC(5,2);
ALTER TABLE carga_contratacao DROP CONSTRAINT IF EXISTS ck_contratacao_percentual;
ALTER TABLE carga_contratacao ADD CONSTRAINT ck_contratacao_percentual CHECK (
    percentual_adiantamento IS NULL OR (percentual_adiantamento >= 0 AND percentual_adiantamento <= 100)
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name = 'carga_contratacao' AND column_name = 'valor_adiantamento') THEN
        UPDATE carga_contratacao
           SET percentual_adiantamento = LEAST(100, round(valor_adiantamento / valor_motorista * 100, 2))
         WHERE percentual_adiantamento IS NULL AND valor_adiantamento IS NOT NULL AND valor_motorista > 0;
        ALTER TABLE carga_contratacao DROP COLUMN valor_adiantamento;
    END IF;
END
$$;

COMMENT ON COLUMN carga_contratacao.peso IS 'Peso final em kg (só quando a carga tem pesos diferentes)';

COMMIT;
