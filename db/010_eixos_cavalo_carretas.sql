-- =====================================================================
-- Arquivo: db/010_eixos_cavalo_carretas.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: eixos separados no cadastro de caminhões.
--   - veiculos.eixos_cavalo: eixos do cavalo mecânico (2 a 4). Vazio em Truck/Toco,
--     que continuam informando só o total em veiculos.eixos.
--   - veiculo_carretas.eixos: eixos de cada carreta (1 a 5; no rodotrem a carreta de trás
--     conta junto os eixos do dolly).
--   - veiculos.eixos continua sendo o total (cavalo + carretas), calculado pela API.
-- Cadastros antigos ficam com as colunas novas vazias até serem editados.
-- Pode ser executado mais de uma vez. Rodar depois do 009, como superusuário (postgres).
-- =====================================================================

BEGIN;

ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS eixos_cavalo SMALLINT;
ALTER TABLE veiculos DROP CONSTRAINT IF EXISTS ck_veiculos_eixos_cavalo;
ALTER TABLE veiculos ADD CONSTRAINT ck_veiculos_eixos_cavalo CHECK (
    eixos_cavalo IS NULL OR (eixos_cavalo BETWEEN 2 AND 4 AND eixos_cavalo <= eixos)
);

ALTER TABLE veiculo_carretas ADD COLUMN IF NOT EXISTS eixos SMALLINT;
ALTER TABLE veiculo_carretas DROP CONSTRAINT IF EXISTS ck_carretas_eixos;
ALTER TABLE veiculo_carretas ADD CONSTRAINT ck_carretas_eixos CHECK (eixos IS NULL OR eixos BETWEEN 1 AND 5);

COMMIT;
