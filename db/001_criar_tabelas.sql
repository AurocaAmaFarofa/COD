-- =====================================================================
-- Arquivo: db/001_criar_tabelas.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: cria as tabelas do primeiro módulo (Comercial).
-- Pode ser executado mais de uma vez: tabelas existentes são ignoradas.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- USUÁRIOS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome          VARCHAR(120) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    senha_hash    VARCHAR(255) NOT NULL,           -- nunca armazenar a senha em texto puro
    ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_usuarios_email_minusculo CHECK (email = lower(email))
);

-- ---------------------------------------------------------------------
-- MÓDULOS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS modulos (
    id         SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo     VARCHAR(30) NOT NULL UNIQUE,
    nome       VARCHAR(60) NOT NULL,
    ordem      SMALLINT    NOT NULL UNIQUE,
    habilitado BOOLEAN     NOT NULL DEFAULT FALSE
);

-- Os cinco módulos do fluxo. Só o Comercial fica habilitado nesta versão.
INSERT INTO modulos (codigo, nome, ordem, habilitado) VALUES
    ('COMERCIAL',   'Comercial',   1, TRUE),
    ('CONTRATACAO', 'Contratação', 2, FALSE),
    ('GR',          'GR',          3, FALSE),
    ('EMBARQUE',    'Embarque',    4, FALSE),
    ('DOCUMENTAL',  'Documental',  5, FALSE)
ON CONFLICT (codigo) DO NOTHING;

-- ---------------------------------------------------------------------
-- PERMISSÕES: quais módulos cada usuário pode acessar
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuario_modulo (
    usuario_id BIGINT      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    modulo_id  SMALLINT    NOT NULL REFERENCES modulos (id),
    ativo      BOOLEAN     NOT NULL DEFAULT TRUE,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, modulo_id)
);

-- ---------------------------------------------------------------------
-- CLIENTES (também usados como destinatários)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome          VARCHAR(150) NOT NULL,
    cnpj          CHAR(14)     UNIQUE,              -- somente dígitos, sem máscara
    ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_clientes_cnpj CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$')
);

-- ---------------------------------------------------------------------
-- LOCAIS DE EMBARQUE (pertencem a um cliente)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS locais_embarque (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cliente_id  BIGINT       NOT NULL REFERENCES clientes (id) ON DELETE RESTRICT,
    nome_local  VARCHAR(150) NOT NULL,
    ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- Necessário para a chave composta em CARGA_COMERCIAL
    CONSTRAINT uq_local_cliente UNIQUE (id, cliente_id)
);

CREATE INDEX IF NOT EXISTS ix_locais_embarque_cliente ON locais_embarque (cliente_id);

-- ---------------------------------------------------------------------
-- PADRÕES DE EMBARQUE (no máximo um por local)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS padroes_embarque (
    local_embarque_id BIGINT      PRIMARY KEY REFERENCES locais_embarque (id) ON DELETE CASCADE,
    descricao         TEXT        NOT NULL,
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- CARGAS (tabela principal: uma linha por carga, independente do módulo)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cargas (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    criado_por       BIGINT      NOT NULL REFERENCES usuarios (id),
    modulo_atual_id  SMALLINT    NOT NULL REFERENCES modulos (id),
    status           VARCHAR(20) NOT NULL DEFAULT 'ativa',
    criada_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizada_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    finalizada_em    TIMESTAMPTZ,
    CONSTRAINT ck_cargas_status CHECK (status IN ('ativa', 'finalizada', 'cancelada')),
    CONSTRAINT ck_cargas_finalizada CHECK (
        (status = 'finalizada') = (finalizada_em IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS ix_cargas_modulo_atual ON cargas (modulo_atual_id);
CREATE INDEX IF NOT EXISTS ix_cargas_status       ON cargas (status);
CREATE INDEX IF NOT EXISTS ix_cargas_criada_em    ON cargas (criada_em);

-- ---------------------------------------------------------------------
-- CARGA_COMERCIAL (campos do RF03; 1:1 com CARGAS)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS carga_comercial (
    carga_id                 BIGINT PRIMARY KEY REFERENCES cargas (id) ON DELETE RESTRICT,

    -- Identificação (obrigatórios no modelo atual; confirmar lista final)
    cliente_id               BIGINT NOT NULL REFERENCES clientes (id),
    destinatario_id          BIGINT NOT NULL REFERENCES clientes (id),
    local_embarque_id        BIGINT NOT NULL,

    -- Garante que o local de embarque pertence ao cliente selecionado
    CONSTRAINT fk_local_do_cliente
        FOREIGN KEY (local_embarque_id, cliente_id)
        REFERENCES locais_embarque (id, cliente_id),

    -- Datas
    dia_embarque             DATE,
    tolerancia_carregamento  DATE,                  -- não obrigatório
    data_limite_entrega      DATE,

    -- Carga
    tipo_carga               VARCHAR(20),
    tipo_carroceria          VARCHAR(20),
    peso                     NUMERIC(14,3),         -- não obrigatório

    -- Valores
    frete_empresa            NUMERIC(14,2),
    frete_motorista          NUMERIC(14,2),

    -- Pedágio
    pedagio_tipo             VARCHAR(20),
    valor_pedagio            NUMERIC(14,2),         -- não obrigatório

    -- Rota
    rota                     TEXT,                  -- não obrigatório

    -- ICMS
    icms_tipo                VARCHAR(20),
    aliquota                 NUMERIC(5,2),

    -- Descarga
    taxa_descarga            NUMERIC(14,2),         -- não obrigatório
    valor_descarga           NUMERIC(14,2),

    -- Cópia do padrão aplicado no momento do cadastro (histórico preservado)
    padrao_embarque_snapshot TEXT,

    CONSTRAINT ck_tipo_carga      CHECK (tipo_carga IN ('Paletizada', 'Sacaria', 'Big Bag')),
    CONSTRAINT ck_tipo_carroceria CHECK (tipo_carroceria IN ('Sider', 'Graneleiro', 'Grade Baixa', 'Baú')),
    CONSTRAINT ck_pedagio_tipo    CHECK (pedagio_tipo IN ('incluso', '+ pedágio')),
    CONSTRAINT ck_icms_tipo       CHECK (icms_tipo IN ('incluso', '+ ICMS')),
    CONSTRAINT ck_peso            CHECK (peso IS NULL OR peso >= 0),
    CONSTRAINT ck_aliquota        CHECK (aliquota IS NULL OR (aliquota >= 0 AND aliquota <= 100))
);

CREATE INDEX IF NOT EXISTS ix_carga_comercial_cliente ON carga_comercial (cliente_id);

COMMIT;
