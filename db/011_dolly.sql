-- =====================================================================
-- Arquivo: db/011_dolly.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: placa de dolly no cadastro de caminhões.
--   Com 3 placas além do cavalo, o usuário diz se a 3ª é mesmo uma carreta; se não for,
--   a placa do meio (ordem 2) é um dolly (o engate com rodas entre as carretas do rodotrem).
--   - veiculo_carretas.tipo: 'carreta' (padrão) ou 'dolly'. Só a ordem 2 pode ser dolly.
-- Pode ser executado mais de uma vez. Rodar depois do 010, como superusuário (postgres).
-- =====================================================================

BEGIN;

ALTER TABLE veiculo_carretas ADD COLUMN IF NOT EXISTS tipo VARCHAR(10) NOT NULL DEFAULT 'carreta';
ALTER TABLE veiculo_carretas DROP CONSTRAINT IF EXISTS ck_carretas_tipo;
ALTER TABLE veiculo_carretas ADD CONSTRAINT ck_carretas_tipo CHECK (
    tipo IN ('carreta', 'dolly') AND (tipo = 'carreta' OR ordem = 2)
);

COMMIT;
