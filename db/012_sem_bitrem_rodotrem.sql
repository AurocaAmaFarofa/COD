-- =====================================================================
-- Arquivo: db/012_sem_bitrem_rodotrem.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: retira os tipos de carroceria Rodotrem e Bitrem. Veículos
--   já cadastrados com esses tipos passam para Graneleiro (o desenho que
--   eles já usavam); placas e eixos das carretas continuam iguais.
-- Pode ser executado mais de uma vez. Rodar depois do 011, como superusuário (postgres).
-- =====================================================================

BEGIN;

UPDATE veiculos SET tipo_carroceria = 'Graneleiro' WHERE tipo_carroceria IN ('Rodotrem', 'Bitrem');

ALTER TABLE veiculos DROP CONSTRAINT IF EXISTS ck_veiculos_carroceria;
ALTER TABLE veiculos ADD CONSTRAINT ck_veiculos_carroceria CHECK (tipo_carroceria IN (
    'Truck (sem carreta)', 'Toco (sem carreta)', 'Sider', 'Graneleiro', 'Grade Baixa',
    'Baú', 'Baú Frigorífico', 'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque'
));

COMMIT;
