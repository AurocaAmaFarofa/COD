-- =====================================================================
-- Arquivo: db/008_carrocerias_nomes.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: tipos de carroceria Rodotrem e Bitrem; nomes de cliente,
--   motorista e proprietário em maiúsculas.
-- Pode ser executado mais de uma vez. Rodar depois do 007, como superusuário (postgres).
-- =====================================================================

BEGIN;

ALTER TABLE veiculos DROP CONSTRAINT IF EXISTS ck_veiculos_carroceria;
ALTER TABLE veiculos ADD CONSTRAINT ck_veiculos_carroceria CHECK (tipo_carroceria IN (
    'Truck (sem carreta)', 'Toco (sem carreta)', 'Sider', 'Graneleiro', 'Grade Baixa',
    'Baú', 'Baú Frigorífico', 'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque',
    'Rodotrem', 'Bitrem'
));

-- Os nomes passam a ser gravados em maiúsculas; ajusta os que já existem.
UPDATE clientes      SET nome = upper(nome) WHERE nome <> upper(nome);
UPDATE motoristas    SET nome = upper(nome) WHERE nome <> upper(nome);
UPDATE proprietarios SET nome = upper(nome) WHERE nome <> upper(nome);

COMMIT;
