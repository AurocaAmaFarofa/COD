-- =====================================================================
-- Arquivo: db/007_cadastros.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: cadastros de cliente (contatos, e-mail, tipo, locais por cidade),
--   motorista, proprietário e veículo (cavalo + carretas), e o registro de
--   cargas canceladas usado pelo dashboard (RF09, RF10, RF11, RF14).
-- Pode ser executado mais de uma vez. Rodar depois do 006, como superusuário (postgres).
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- CIDADES: lista oficial de municípios do IBGE. O back-end preenche a tabela
-- sozinho na primeira busca (API pública de localidades do IBGE) e, a partir
-- daí, valida os locais de embarque contra ela.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cidades (
    id         INTEGER      PRIMARY KEY,        -- código do município no IBGE
    nome       VARCHAR(100) NOT NULL,
    uf         CHAR(2)      NOT NULL,
    nome_busca VARCHAR(100) NOT NULL,           -- minúsculo e sem acentos, para a pesquisa
    CONSTRAINT ck_cidades_uf CHECK (uf ~ '^[A-Z]{2}$')
);

CREATE INDEX IF NOT EXISTS ix_cidades_busca ON cidades (nome_busca);

-- ---------------------------------------------------------------------
-- CLIENTES: e-mail, tipo (remetente e/ou destinatário) e template padrão.
-- ---------------------------------------------------------------------
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS email           VARCHAR(255);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS remetente       BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS destinatario    BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS template_padrao TEXT;

-- CNPJ é obrigatório (RF11). Clientes antigos sem CNPJ impedem esta linha: corrija-os antes.
ALTER TABLE clientes ALTER COLUMN cnpj SET NOT NULL;

ALTER TABLE clientes DROP CONSTRAINT IF EXISTS ck_clientes_email;
ALTER TABLE clientes ADD CONSTRAINT ck_clientes_email CHECK (email IS NULL OR email = lower(email));

-- Contatos do cliente: cada telefone é um registro independente (só dígitos, com DDD).
CREATE TABLE IF NOT EXISTS cliente_contatos (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cliente_id BIGINT      NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
    telefone   VARCHAR(11) NOT NULL,
    ordem      SMALLINT    NOT NULL DEFAULT 1,
    CONSTRAINT ck_contato_telefone CHECK (telefone ~ '^[0-9]{10,11}$')
);

CREATE INDEX IF NOT EXISTS ix_cliente_contatos_cliente ON cliente_contatos (cliente_id);

-- ---------------------------------------------------------------------
-- LOCAIS DE EMBARQUE: padrão "NOME-CIDADE UF". O nome fica em maiúsculas e a
-- cidade aponta para a lista do IBGE, então não existe local com cidade inventada.
-- ---------------------------------------------------------------------
ALTER TABLE locais_embarque ADD COLUMN IF NOT EXISTS cidade_id INTEGER REFERENCES cidades (id);

-- Locais antigos sem cidade impedem esta linha: complete a cidade deles antes.
ALTER TABLE locais_embarque ALTER COLUMN cidade_id SET NOT NULL;

ALTER TABLE locais_embarque DROP CONSTRAINT IF EXISTS ck_local_maiusculo;
ALTER TABLE locais_embarque ADD CONSTRAINT ck_local_maiusculo
    CHECK (nome_local = upper(nome_local) AND nome_local !~ '-' AND btrim(nome_local) <> '');

-- ---------------------------------------------------------------------
-- CARGA_COMERCIAL: a "Taxa de descarga" é um texto livre na tela (ex.: "por conta do cliente").
-- ---------------------------------------------------------------------
ALTER TABLE carga_comercial ALTER COLUMN taxa_descarga TYPE VARCHAR(100) USING taxa_descarga::text;

-- ---------------------------------------------------------------------
-- CARGAS CANCELADAS: a carga é excluída (RF14); fica só este registro para o dashboard.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cargas_canceladas (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    carga_id      BIGINT        NOT NULL,       -- id que a carga tinha (a carga não existe mais)
    cliente_id    BIGINT        REFERENCES clientes (id) ON DELETE SET NULL,
    frete_empresa NUMERIC(14,2),
    motivo        TEXT,
    cancelado_por BIGINT        REFERENCES usuarios (id) ON DELETE SET NULL,
    cancelado_em  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_cargas_canceladas_em ON cargas_canceladas (cancelado_em);

-- ---------------------------------------------------------------------
-- PROPRIETÁRIOS (dono do caminhão). O código é digitado pelo usuário e não se repete.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proprietarios (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo        VARCHAR(30)  NOT NULL UNIQUE,
    nome          VARCHAR(150) NOT NULL,
    ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- MOTORISTAS (RF09). Excluir = inativar; o CPF continua único para poder reativar.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS motoristas (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome          VARCHAR(150) NOT NULL,
    cpf           CHAR(11)     NOT NULL UNIQUE,  -- só dígitos
    telefone      VARCHAR(11),                   -- só dígitos, com DDD
    ativo         BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_motoristas_cpf      CHECK (cpf ~ '^[0-9]{11}$'),
    CONSTRAINT ck_motoristas_telefone CHECK (telefone IS NULL OR telefone ~ '^[0-9]{10,11}$')
);

-- ---------------------------------------------------------------------
-- VEÍCULOS (RF10): cavalo + 0 a 3 carretas. Um motorista por veículo e um veículo
-- por motorista (UNIQUE em motorista_id). Excluir = inativar e soltar o motorista.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS veiculos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placa_cavalo    CHAR(7)     NOT NULL UNIQUE,  -- maiúsculas, sem hífen (antiga ou Mercosul)
    proprietario_id BIGINT      REFERENCES proprietarios (id),
    tipo_carroceria VARCHAR(30) NOT NULL,
    eixos           SMALLINT    NOT NULL,
    motorista_id    BIGINT      UNIQUE REFERENCES motoristas (id),
    ativo           BOOLEAN     NOT NULL DEFAULT TRUE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_veiculos_placa      CHECK (placa_cavalo ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
    CONSTRAINT ck_veiculos_eixos      CHECK (eixos BETWEEN 2 AND 12),
    CONSTRAINT ck_veiculos_inativo    CHECK (ativo OR motorista_id IS NULL),
    CONSTRAINT ck_veiculos_carroceria CHECK (tipo_carroceria IN (
        'Truck (sem carreta)', 'Toco (sem carreta)', 'Sider', 'Graneleiro', 'Grade Baixa',
        'Baú', 'Baú Frigorífico', 'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque'
    ))
);

CREATE TABLE IF NOT EXISTS veiculo_carretas (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    veiculo_id BIGINT   NOT NULL REFERENCES veiculos (id) ON DELETE CASCADE,
    placa      CHAR(7)  NOT NULL UNIQUE,
    ordem      SMALLINT NOT NULL,
    CONSTRAINT ck_carretas_placa CHECK (placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
    CONSTRAINT ck_carretas_ordem CHECK (ordem BETWEEN 1 AND 3),
    CONSTRAINT uq_carreta_ordem  UNIQUE (veiculo_id, ordem)
);

-- O 005 já dá acesso automático a tabelas novas; repetido aqui para quem rodou fora de ordem.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON
            cidades, cliente_contatos, cargas_canceladas, proprietarios,
            motoristas, veiculos, veiculo_carretas
        TO kanban_app;
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kanban_app;
    END IF;
END
$$;

COMMIT;
