-- =====================================================================
-- Arquivo: db/013_carroceria_truck.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: carroceria do Truck/Toco (montada no próprio chassi).
--   Fica vazia nos veículos com carreta e nos Truck/Toco já cadastrados
--   (o sistema pede a carroceria na próxima edição). Toco tem 2 eixos e
--   Truck de 3 a 5: a regra fica na API, para não travar cadastros antigos.
-- Pode ser executado mais de uma vez. Rodar depois do 012, como superusuário (postgres).
-- =====================================================================

BEGIN;

ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS carroceria_truck VARCHAR(30);

ALTER TABLE veiculos DROP CONSTRAINT IF EXISTS ck_veiculos_carroceria_truck;
ALTER TABLE veiculos ADD CONSTRAINT ck_veiculos_carroceria_truck CHECK (
    carroceria_truck IS NULL OR (
        tipo_carroceria IN ('Truck (sem carreta)', 'Toco (sem carreta)')
        AND carroceria_truck IN ('Baú', 'Baú Frigorífico', 'Sider', 'Graneleiro', 'Grade Baixa', 'Caçamba', 'Tanque')
    )
);

COMMIT;
