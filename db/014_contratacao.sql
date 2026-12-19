-- =====================================================================
-- Arquivo: db/014_contratacao.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição:
--   - Comercial: "Tipo de carroceria" passa a aceitar várias carrocerias
--     (lista de carrocerias do cadastro de veículos);
--   - Comercial: pedágio ganha a opção "sem pedágio";
--   - Motoristas: Código ATUA (igual ao do proprietário);
--   - Contratação: tabela carga_contratacao (1:1 com cargas).
-- Pode ser executado mais de uma vez. Rodar depois do 013, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- CARGA_COMERCIAL: tipo_carroceria vira lista (VARCHAR(30)[]).
-- As cargas que já existem ficam com a carroceria que tinham.
-- ---------------------------------------------------------------------
ALTER TABLE carga_comercial DROP CONSTRAINT IF EXISTS ck_tipo_carroceria;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name = 'carga_comercial' AND column_name = 'tipo_carroceria'
                  AND data_type <> 'ARRAY') THEN
        ALTER TABLE carga_comercial
            ALTER COLUMN tipo_carroceria TYPE VARCHAR(30)[]
            USING CASE WHEN tipo_carroceria IS NULL THEN NULL ELSE ARRAY[tipo_carroceria]::VARCHAR(30)[] END;
    END IF;
END
$$;

-- Igual a CARROCERIAS em src/routes/cargas.js e web/src/config/veiculos.js.
ALTER TABLE carga_comercial ADD CONSTRAINT ck_tipo_carroceria CHECK (
    tipo_carroceria IS NULL OR (
        cardinality(tipo_carroceria) >= 1
        AND tipo_carroceria <@ ARRAY['Sider', 'Graneleiro', 'Grade Baixa', 'Baú', 'Baú Frigorífico',
                                     'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque']::VARCHAR(30)[]
    )
);

-- Pedágio: incluso, + pedágio ou sem pedágio.
ALTER TABLE carga_comercial DROP CONSTRAINT IF EXISTS ck_pedagio_tipo;
ALTER TABLE carga_comercial ADD CONSTRAINT ck_pedagio_tipo CHECK (pedagio_tipo IN ('incluso', '+ pedágio', 'sem pedágio'));

-- ---------------------------------------------------------------------
-- MOTORISTAS: Código ATUA. Fica vazio nos motoristas já cadastrados
-- (o sistema pede o código na próxima edição). Não repete entre motoristas.
-- ---------------------------------------------------------------------
ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS codigo_atua VARCHAR(30);
ALTER TABLE motoristas DROP CONSTRAINT IF EXISTS ck_motoristas_codigo_atua;
ALTER TABLE motoristas ADD CONSTRAINT ck_motoristas_codigo_atua CHECK (codigo_atua IS NULL OR btrim(codigo_atua) <> '');
CREATE UNIQUE INDEX IF NOT EXISTS uq_motoristas_codigo_atua ON motoristas (lower(codigo_atua));

-- ---------------------------------------------------------------------
-- CARGA_CONTRATACAO (1:1 com CARGAS). Some quando a carga volta ao Comercial (RF12).
-- "Contratado" é sempre obrigatório; os demais campos só quando contratado = TRUE
-- (a regra completa fica na API, em src/routes/cargas.js).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS carga_contratacao (
    carga_id             BIGINT PRIMARY KEY REFERENCES cargas (id) ON DELETE CASCADE,
    contratado           BOOLEAN       NOT NULL,
    valor_motorista      NUMERIC(14,2),            -- valor fechado com o motorista
    motorista_id         BIGINT        REFERENCES motoristas (id),
    veiculo_id           BIGINT        REFERENCES veiculos (id),  -- caminhão do motorista ao contratar (vazio = sem placas)
    peso                 NUMERIC(14,3),            -- kg
    tipo_veiculo         VARCHAR(20),
    tipo_carroceria      VARCHAR(30),
    forma_pagamento      VARCHAR(10),
    forma_pagamento_outro VARCHAR(100),
    valor_adiantamento   NUMERIC(14,2),            -- R$
    modelo_tag           VARCHAR(100),
    atualizado_por       BIGINT        REFERENCES usuarios (id),
    atualizado_em        TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_contratacao_valor        CHECK (valor_motorista IS NULL OR valor_motorista >= 0),
    CONSTRAINT ck_contratacao_peso         CHECK (peso IS NULL OR peso >= 0),
    CONSTRAINT ck_contratacao_adiantamento CHECK (valor_adiantamento IS NULL OR valor_adiantamento >= 0),
    CONSTRAINT ck_contratacao_tipo_veiculo CHECK (tipo_veiculo IS NULL OR tipo_veiculo IN (
        'Toco', 'Truck', 'Carreta', 'Bitrem', 'Tritrem', 'Rodotrem'
    )),
    CONSTRAINT ck_contratacao_carroceria   CHECK (tipo_carroceria IS NULL OR tipo_carroceria IN (
        'Sider', 'Graneleiro', 'Grade Baixa', 'Baú', 'Baú Frigorífico',
        'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque'
    )),
    CONSTRAINT ck_contratacao_pagamento    CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('REPOM', 'PIX', 'Outro')),
    CONSTRAINT ck_contratacao_outro        CHECK (
        (forma_pagamento = 'Outro') = (forma_pagamento_outro IS NOT NULL AND btrim(forma_pagamento_outro) <> '')
        OR (forma_pagamento IS NULL AND forma_pagamento_outro IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS ix_carga_contratacao_motorista ON carga_contratacao (motorista_id);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON carga_contratacao TO kanban_app;
    END IF;
END
$$;

COMMIT;
