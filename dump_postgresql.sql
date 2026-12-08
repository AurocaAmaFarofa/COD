-- =====================================================================
-- KanbanRTC: estrutura do banco (sem dados de operação).
-- Contém tabelas, índices, permissões e a lista de módulos do sistema.
--
-- Para recriar em um banco novo e vazio, com o usuário "postgres":
--   1) CREATE ROLE kanban_app LOGIN;   (defina a senha depois: ALTER ROLE ... PASSWORD)
--   2) CREATE DATABASE nome_do_banco;
--   3) psql -U postgres -d nome_do_banco -v ON_ERROR_STOP=1 -f dump_postgresql.sql
--   4) GRANT CONNECT ON DATABASE nome_do_banco TO kanban_app;
--
-- Arquivo gerado: não edite à mão. Depois de mudar o banco, rode: npm run dump
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict kanbanrtc

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: bloquear_alteracao_auditoria(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bloquear_alteracao_auditoria() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'A auditoria é somente de leitura.';
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auditoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria (
    id bigint NOT NULL,
    evento character varying(40) NOT NULL,
    usuario_id bigint,
    email character varying(255),
    ip character varying(64),
    detalhes jsonb,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    entidade character varying(40),
    entidade_id character varying(80)
);


--
-- Name: auditoria_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auditoria ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.auditoria_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: carga_comercial; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carga_comercial (
    carga_id bigint NOT NULL,
    cliente_id bigint NOT NULL,
    destinatario_id bigint NOT NULL,
    local_embarque_id bigint NOT NULL,
    dia_embarque date,
    tolerancia_carregamento date,
    data_limite_entrega date,
    tipo_carga character varying(20),
    tipo_carroceria character varying(30)[],
    peso numeric(14,3),
    frete_bruto numeric(14,2),
    frete_motorista numeric(14,2),
    pedagio_tipo character varying(20),
    valor_pedagio numeric(14,2),
    rota text,
    icms_tipo character varying(20),
    aliquota numeric(5,2),
    taxa_descarga character varying(100),
    valor_descarga numeric(14,2),
    padrao_embarque_snapshot text,
    mercadoria_id bigint,
    frete_tipo character varying(20),
    valor_tonelada numeric(14,2),
    peso_tipo character varying(20),
    CONSTRAINT ck_aliquota CHECK (((aliquota IS NULL) OR ((aliquota >= (0)::numeric) AND (aliquota <= (100)::numeric)))),
    CONSTRAINT ck_frete_tipo CHECK (((frete_tipo)::text = ANY ((ARRAY['por tonelada'::character varying, 'fechada'::character varying])::text[]))),
    CONSTRAINT ck_icms_tipo CHECK (((icms_tipo)::text = ANY ((ARRAY['incluso'::character varying, '+ ICMS'::character varying])::text[]))),
    CONSTRAINT ck_pedagio_tipo CHECK (((pedagio_tipo)::text = ANY ((ARRAY['incluso'::character varying, '+ pedágio'::character varying, 'sem pedágio'::character varying])::text[]))),
    CONSTRAINT ck_peso CHECK (((peso IS NULL) OR (peso >= (0)::numeric))),
    CONSTRAINT ck_peso_tipo CHECK (((peso_tipo)::text = ANY ((ARRAY['peso único'::character varying, 'pesos diferentes'::character varying])::text[]))),
    CONSTRAINT ck_tipo_carga CHECK (((tipo_carga)::text = ANY ((ARRAY['Paletizada'::character varying, 'Sacaria'::character varying, 'Big Bag'::character varying])::text[]))),
    CONSTRAINT ck_tipo_carroceria CHECK (((tipo_carroceria IS NULL) OR ((cardinality(tipo_carroceria) >= 1) AND (tipo_carroceria <@ ARRAY['Sider'::character varying(30), 'Graneleiro'::character varying(30), 'Grade Baixa'::character varying(30), 'Baú'::character varying(30), 'Baú Frigorífico'::character varying(30), 'Caçamba'::character varying(30), 'Prancha'::character varying(30), 'Porta-contêiner'::character varying(30), 'Tanque'::character varying(30)])))),
    CONSTRAINT ck_valor_tonelada CHECK (((valor_tonelada IS NULL) OR (valor_tonelada >= (0)::numeric)))
);


--
-- Name: COLUMN carga_comercial.peso; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.carga_comercial.peso IS 'Peso da carga em kg';


--
-- Name: carga_contratacao; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carga_contratacao (
    carga_id bigint NOT NULL,
    contratado boolean NOT NULL,
    valor_motorista numeric(14,2),
    motorista_id bigint,
    veiculo_id bigint,
    peso numeric(14,3),
    tipo_veiculo character varying(20),
    tipo_carroceria character varying(30),
    forma_pagamento character varying(10),
    forma_pagamento_outro character varying(100),
    modelo_tag character varying(100),
    atualizado_por bigint,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    percentual_adiantamento numeric(5,2),
    CONSTRAINT ck_contratacao_carroceria CHECK (((tipo_carroceria IS NULL) OR ((tipo_carroceria)::text = ANY ((ARRAY['Sider'::character varying, 'Graneleiro'::character varying, 'Grade Baixa'::character varying, 'Baú'::character varying, 'Baú Frigorífico'::character varying, 'Caçamba'::character varying, 'Prancha'::character varying, 'Porta-contêiner'::character varying, 'Tanque'::character varying])::text[])))),
    CONSTRAINT ck_contratacao_outro CHECK (((((forma_pagamento)::text = 'Outro'::text) = ((forma_pagamento_outro IS NOT NULL) AND (btrim((forma_pagamento_outro)::text) <> ''::text))) OR ((forma_pagamento IS NULL) AND (forma_pagamento_outro IS NULL)))),
    CONSTRAINT ck_contratacao_pagamento CHECK (((forma_pagamento IS NULL) OR ((forma_pagamento)::text = ANY ((ARRAY['REPOM'::character varying, 'PIX'::character varying, 'Outro'::character varying])::text[])))),
    CONSTRAINT ck_contratacao_percentual CHECK (((percentual_adiantamento IS NULL) OR ((percentual_adiantamento >= (0)::numeric) AND (percentual_adiantamento <= (100)::numeric)))),
    CONSTRAINT ck_contratacao_peso CHECK (((peso IS NULL) OR (peso >= (0)::numeric))),
    CONSTRAINT ck_contratacao_tipo_veiculo CHECK (((tipo_veiculo IS NULL) OR ((tipo_veiculo)::text = ANY ((ARRAY['Toco'::character varying, 'Truck'::character varying, 'Carreta'::character varying, 'Bitrem'::character varying, 'Tritrem'::character varying, 'Rodotrem'::character varying])::text[])))),
    CONSTRAINT ck_contratacao_valor CHECK (((valor_motorista IS NULL) OR (valor_motorista >= (0)::numeric)))
);


--
-- Name: COLUMN carga_contratacao.peso; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.carga_contratacao.peso IS 'Peso final em kg (só quando a carga tem pesos diferentes)';


--
-- Name: carga_gr; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carga_gr (
    carga_id bigint NOT NULL,
    cadastro_atua boolean NOT NULL,
    cadastro_atua_em timestamp with time zone,
    cadastro_apprtc boolean NOT NULL,
    cadastro_apprtc_em timestamp with time zone,
    status_gr character varying(30) NOT NULL,
    atualizado_por bigint,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_gr_apprtc_em CHECK ((cadastro_apprtc = (cadastro_apprtc_em IS NOT NULL))),
    CONSTRAINT ck_gr_atua_em CHECK ((cadastro_atua = (cadastro_atua_em IS NOT NULL))),
    CONSTRAINT ck_gr_status CHECK (((status_gr)::text = ANY ((ARRAY['Aguardando documento'::character varying, 'Aprovado'::character varying, 'Reprovado'::character varying, 'Liberado'::character varying])::text[])))
);


--
-- Name: cargas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas (
    id bigint NOT NULL,
    criado_por bigint NOT NULL,
    modulo_atual_id smallint NOT NULL,
    status character varying(20) DEFAULT 'ativa'::character varying NOT NULL,
    criada_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizada_em timestamp with time zone DEFAULT now() NOT NULL,
    finalizada_em timestamp with time zone,
    CONSTRAINT ck_cargas_finalizada CHECK ((((status)::text = 'finalizada'::text) = (finalizada_em IS NOT NULL))),
    CONSTRAINT ck_cargas_status CHECK (((status)::text = ANY ((ARRAY['ativa'::character varying, 'finalizada'::character varying, 'cancelada'::character varying])::text[])))
);


--
-- Name: cargas_canceladas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas_canceladas (
    id bigint NOT NULL,
    carga_id bigint NOT NULL,
    cliente_id bigint,
    frete_bruto numeric(14,2),
    motivo text,
    cancelado_por bigint,
    cancelado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: cargas_canceladas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cargas_canceladas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cargas_canceladas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cargas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cargas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cargas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cidades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cidades (
    id integer NOT NULL,
    nome character varying(100) NOT NULL,
    uf character(2) NOT NULL,
    nome_busca character varying(100) NOT NULL,
    CONSTRAINT ck_cidades_uf CHECK ((uf ~ '^[A-Z]{2}$'::text))
);


--
-- Name: cliente_contatos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cliente_contatos (
    id bigint NOT NULL,
    cliente_id bigint NOT NULL,
    telefone character varying(11) NOT NULL,
    ordem smallint DEFAULT 1 NOT NULL,
    CONSTRAINT ck_contato_telefone CHECK (((telefone)::text ~ '^[0-9]{10,11}$'::text))
);


--
-- Name: cliente_contatos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cliente_contatos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cliente_contatos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: clientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clientes (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    cnpj character(14) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    email character varying(255),
    remetente boolean DEFAULT false NOT NULL,
    destinatario boolean DEFAULT false NOT NULL,
    template_padrao text,
    CONSTRAINT ck_clientes_cnpj CHECK (((cnpj IS NULL) OR (cnpj ~ '^[0-9]{14}$'::text))),
    CONSTRAINT ck_clientes_email CHECK (((email IS NULL) OR ((email)::text = lower((email)::text))))
);


--
-- Name: clientes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.clientes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.clientes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: codigos_verificacao; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.codigos_verificacao (
    id bigint NOT NULL,
    email character varying(255) NOT NULL,
    finalidade character varying(30) NOT NULL,
    codigo_hash character(64) NOT NULL,
    tentativas smallint DEFAULT 0 NOT NULL,
    expira_em timestamp with time zone NOT NULL,
    usado_em timestamp with time zone,
    criado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: codigos_verificacao_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.codigos_verificacao ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.codigos_verificacao_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: locais_embarque; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.locais_embarque (
    id bigint NOT NULL,
    cliente_id bigint NOT NULL,
    nome_local character varying(150) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    cidade_id integer NOT NULL,
    CONSTRAINT ck_local_maiusculo CHECK ((((nome_local)::text = upper((nome_local)::text)) AND ((nome_local)::text !~ '-'::text) AND (btrim((nome_local)::text) <> ''::text)))
);


--
-- Name: locais_embarque_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.locais_embarque ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.locais_embarque_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: mercadorias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mercadorias (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_mercadorias_nome CHECK ((btrim((nome)::text) <> ''::text))
);


--
-- Name: mercadorias_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.mercadorias ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.mercadorias_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: modulos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.modulos (
    id smallint NOT NULL,
    codigo character varying(30) NOT NULL,
    nome character varying(60) NOT NULL,
    ordem smallint NOT NULL,
    habilitado boolean DEFAULT false NOT NULL
);


--
-- Name: modulos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.modulos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.modulos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: motoristas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.motoristas (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    cpf character(11) NOT NULL,
    telefone character varying(11),
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    codigo_atua character varying(30),
    CONSTRAINT ck_motoristas_codigo_atua CHECK (((codigo_atua IS NULL) OR (btrim((codigo_atua)::text) <> ''::text))),
    CONSTRAINT ck_motoristas_cpf CHECK ((cpf ~ '^[0-9]{11}$'::text)),
    CONSTRAINT ck_motoristas_telefone CHECK (((telefone IS NULL) OR ((telefone)::text ~ '^[0-9]{10,11}$'::text)))
);


--
-- Name: motoristas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.motoristas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.motoristas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: padroes_embarque; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.padroes_embarque (
    local_embarque_id bigint NOT NULL,
    descricao text NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: proprietarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proprietarios (
    id bigint NOT NULL,
    codigo character varying(30) NOT NULL,
    nome character varying(150) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: proprietarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.proprietarios ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.proprietarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuario_modulo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuario_modulo (
    usuario_id bigint NOT NULL,
    modulo_id smallint NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id bigint NOT NULL,
    nome character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    senha_hash character varying(255),
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    google_sub character varying(255),
    foto_url text,
    papel character varying(20) DEFAULT 'usuario'::character varying NOT NULL,
    token_versao integer DEFAULT 0 NOT NULL,
    exige_verificacao boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_usuarios_email_minusculo CHECK (((email)::text = lower((email)::text))),
    CONSTRAINT ck_usuarios_papel CHECK (((papel)::text = ANY ((ARRAY['usuario'::character varying, 'admin'::character varying])::text[])))
);


--
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuarios_permitidos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios_permitidos (
    email character varying(255) NOT NULL,
    modulos character varying(30)[] DEFAULT '{}'::character varying[] NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    convite_hash character(64),
    convite_expira_em timestamp with time zone,
    CONSTRAINT ck_permitidos_email_minusculo CHECK (((email)::text = lower((email)::text)))
);


--
-- Name: veiculo_carretas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.veiculo_carretas (
    id bigint NOT NULL,
    veiculo_id bigint NOT NULL,
    placa character(7) NOT NULL,
    ordem smallint NOT NULL,
    eixos smallint,
    tipo character varying(10) DEFAULT 'carreta'::character varying NOT NULL,
    CONSTRAINT ck_carretas_eixos CHECK (((eixos IS NULL) OR ((eixos >= 1) AND (eixos <= 5)))),
    CONSTRAINT ck_carretas_ordem CHECK (((ordem >= 1) AND (ordem <= 3))),
    CONSTRAINT ck_carretas_placa CHECK ((placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'::text)),
    CONSTRAINT ck_carretas_tipo CHECK ((((tipo)::text = ANY ((ARRAY['carreta'::character varying, 'dolly'::character varying])::text[])) AND (((tipo)::text = 'carreta'::text) OR (ordem = 2))))
);


--
-- Name: veiculo_carretas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.veiculo_carretas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.veiculo_carretas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: veiculos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.veiculos (
    id bigint NOT NULL,
    placa_cavalo character(7) NOT NULL,
    proprietario_id bigint,
    tipo_carroceria character varying(30) NOT NULL,
    eixos smallint NOT NULL,
    motorista_id bigint,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    eixos_cavalo smallint,
    carroceria_truck character varying(30),
    CONSTRAINT ck_veiculos_carroceria CHECK (((tipo_carroceria)::text = ANY ((ARRAY['Truck (sem carreta)'::character varying, 'Toco (sem carreta)'::character varying, 'Sider'::character varying, 'Graneleiro'::character varying, 'Grade Baixa'::character varying, 'Baú'::character varying, 'Baú Frigorífico'::character varying, 'Caçamba'::character varying, 'Prancha'::character varying, 'Porta-contêiner'::character varying, 'Tanque'::character varying, 'Rodotrem'::character varying, 'Bitrem'::character varying])::text[]))),
    CONSTRAINT ck_veiculos_carroceria_truck CHECK (((carroceria_truck IS NULL) OR (((tipo_carroceria)::text = ANY ((ARRAY['Truck (sem carreta)'::character varying, 'Toco (sem carreta)'::character varying])::text[])) AND ((carroceria_truck)::text = ANY ((ARRAY['Baú'::character varying, 'Baú Frigorífico'::character varying, 'Sider'::character varying, 'Graneleiro'::character varying, 'Grade Baixa'::character varying, 'Caçamba'::character varying, 'Tanque'::character varying])::text[]))))),
    CONSTRAINT ck_veiculos_eixos CHECK (((eixos >= 2) AND (eixos <= 12))),
    CONSTRAINT ck_veiculos_eixos_cavalo CHECK (((eixos_cavalo IS NULL) OR (((eixos_cavalo >= 2) AND (eixos_cavalo <= 4)) AND (eixos_cavalo <= eixos)))),
    CONSTRAINT ck_veiculos_inativo CHECK ((ativo OR (motorista_id IS NULL))),
    CONSTRAINT ck_veiculos_placa CHECK ((placa_cavalo ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'::text))
);


--
-- Name: veiculos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.veiculos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.veiculos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: auditoria auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_pkey PRIMARY KEY (id);


--
-- Name: carga_comercial carga_comercial_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT carga_comercial_pkey PRIMARY KEY (carga_id);


--
-- Name: carga_contratacao carga_contratacao_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_contratacao
    ADD CONSTRAINT carga_contratacao_pkey PRIMARY KEY (carga_id);


--
-- Name: carga_gr carga_gr_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_gr
    ADD CONSTRAINT carga_gr_pkey PRIMARY KEY (carga_id);


--
-- Name: cargas_canceladas cargas_canceladas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_canceladas
    ADD CONSTRAINT cargas_canceladas_pkey PRIMARY KEY (id);


--
-- Name: cargas cargas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas
    ADD CONSTRAINT cargas_pkey PRIMARY KEY (id);


--
-- Name: cidades cidades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cidades
    ADD CONSTRAINT cidades_pkey PRIMARY KEY (id);


--
-- Name: cliente_contatos cliente_contatos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente_contatos
    ADD CONSTRAINT cliente_contatos_pkey PRIMARY KEY (id);


--
-- Name: clientes clientes_cnpj_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_cnpj_key UNIQUE (cnpj);


--
-- Name: clientes clientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_pkey PRIMARY KEY (id);


--
-- Name: codigos_verificacao codigos_verificacao_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.codigos_verificacao
    ADD CONSTRAINT codigos_verificacao_pkey PRIMARY KEY (id);


--
-- Name: locais_embarque locais_embarque_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locais_embarque
    ADD CONSTRAINT locais_embarque_pkey PRIMARY KEY (id);


--
-- Name: mercadorias mercadorias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mercadorias
    ADD CONSTRAINT mercadorias_pkey PRIMARY KEY (id);


--
-- Name: modulos modulos_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos
    ADD CONSTRAINT modulos_codigo_key UNIQUE (codigo);


--
-- Name: modulos modulos_ordem_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos
    ADD CONSTRAINT modulos_ordem_key UNIQUE (ordem);


--
-- Name: modulos modulos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos
    ADD CONSTRAINT modulos_pkey PRIMARY KEY (id);


--
-- Name: motoristas motoristas_cpf_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.motoristas
    ADD CONSTRAINT motoristas_cpf_key UNIQUE (cpf);


--
-- Name: motoristas motoristas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.motoristas
    ADD CONSTRAINT motoristas_pkey PRIMARY KEY (id);


--
-- Name: padroes_embarque padroes_embarque_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.padroes_embarque
    ADD CONSTRAINT padroes_embarque_pkey PRIMARY KEY (local_embarque_id);


--
-- Name: proprietarios proprietarios_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proprietarios
    ADD CONSTRAINT proprietarios_codigo_key UNIQUE (codigo);


--
-- Name: proprietarios proprietarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proprietarios
    ADD CONSTRAINT proprietarios_pkey PRIMARY KEY (id);


--
-- Name: veiculo_carretas uq_carreta_ordem; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculo_carretas
    ADD CONSTRAINT uq_carreta_ordem UNIQUE (veiculo_id, ordem);


--
-- Name: locais_embarque uq_local_cliente; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locais_embarque
    ADD CONSTRAINT uq_local_cliente UNIQUE (id, cliente_id);


--
-- Name: usuario_modulo usuario_modulo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario_modulo
    ADD CONSTRAINT usuario_modulo_pkey PRIMARY KEY (usuario_id, modulo_id);


--
-- Name: usuarios usuarios_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_email_key UNIQUE (email);


--
-- Name: usuarios_permitidos usuarios_permitidos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_permitidos
    ADD CONSTRAINT usuarios_permitidos_pkey PRIMARY KEY (email);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: veiculo_carretas veiculo_carretas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculo_carretas
    ADD CONSTRAINT veiculo_carretas_pkey PRIMARY KEY (id);


--
-- Name: veiculo_carretas veiculo_carretas_placa_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculo_carretas
    ADD CONSTRAINT veiculo_carretas_placa_key UNIQUE (placa);


--
-- Name: veiculos veiculos_motorista_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculos
    ADD CONSTRAINT veiculos_motorista_id_key UNIQUE (motorista_id);


--
-- Name: veiculos veiculos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculos
    ADD CONSTRAINT veiculos_pkey PRIMARY KEY (id);


--
-- Name: veiculos veiculos_placa_cavalo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculos
    ADD CONSTRAINT veiculos_placa_cavalo_key UNIQUE (placa_cavalo);


--
-- Name: ix_auditoria_criado_em; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_auditoria_criado_em ON public.auditoria USING btree (criado_em);


--
-- Name: ix_auditoria_entidade; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_auditoria_entidade ON public.auditoria USING btree (entidade, entidade_id);


--
-- Name: ix_auditoria_evento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_auditoria_evento ON public.auditoria USING btree (evento);


--
-- Name: ix_auditoria_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_auditoria_usuario ON public.auditoria USING btree (usuario_id);


--
-- Name: ix_carga_comercial_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_carga_comercial_cliente ON public.carga_comercial USING btree (cliente_id);


--
-- Name: ix_carga_comercial_mercadoria; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_carga_comercial_mercadoria ON public.carga_comercial USING btree (mercadoria_id);


--
-- Name: ix_carga_contratacao_motorista; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_carga_contratacao_motorista ON public.carga_contratacao USING btree (motorista_id);


--
-- Name: ix_cargas_canceladas_em; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cargas_canceladas_em ON public.cargas_canceladas USING btree (cancelado_em);


--
-- Name: ix_cargas_criada_em; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cargas_criada_em ON public.cargas USING btree (criada_em);


--
-- Name: ix_cargas_modulo_atual; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cargas_modulo_atual ON public.cargas USING btree (modulo_atual_id);


--
-- Name: ix_cargas_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cargas_status ON public.cargas USING btree (status);


--
-- Name: ix_cidades_busca; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cidades_busca ON public.cidades USING btree (nome_busca);


--
-- Name: ix_cliente_contatos_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cliente_contatos_cliente ON public.cliente_contatos USING btree (cliente_id);


--
-- Name: ix_codigos_email_finalidade; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_codigos_email_finalidade ON public.codigos_verificacao USING btree (email, finalidade, criado_em DESC);


--
-- Name: ix_locais_embarque_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_locais_embarque_cliente ON public.locais_embarque USING btree (cliente_id);


--
-- Name: uq_mercadorias_nome; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_mercadorias_nome ON public.mercadorias USING btree (lower((nome)::text));


--
-- Name: uq_motoristas_codigo_atua; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_motoristas_codigo_atua ON public.motoristas USING btree (lower((codigo_atua)::text));


--
-- Name: uq_usuarios_google_sub; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_usuarios_google_sub ON public.usuarios USING btree (google_sub) WHERE (google_sub IS NOT NULL);


--
-- Name: auditoria trg_auditoria_imutavel; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auditoria_imutavel BEFORE DELETE OR UPDATE ON public.auditoria FOR EACH ROW EXECUTE FUNCTION public.bloquear_alteracao_auditoria();


--
-- Name: auditoria trg_auditoria_sem_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auditoria_sem_truncate BEFORE TRUNCATE ON public.auditoria FOR EACH STATEMENT EXECUTE FUNCTION public.bloquear_alteracao_auditoria();


--
-- Name: auditoria auditoria_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: carga_comercial carga_comercial_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT carga_comercial_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas(id) ON DELETE RESTRICT;


--
-- Name: carga_comercial carga_comercial_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT carga_comercial_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- Name: carga_comercial carga_comercial_destinatario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT carga_comercial_destinatario_id_fkey FOREIGN KEY (destinatario_id) REFERENCES public.clientes(id);


--
-- Name: carga_comercial carga_comercial_mercadoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT carga_comercial_mercadoria_id_fkey FOREIGN KEY (mercadoria_id) REFERENCES public.mercadorias(id);


--
-- Name: carga_contratacao carga_contratacao_atualizado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_contratacao
    ADD CONSTRAINT carga_contratacao_atualizado_por_fkey FOREIGN KEY (atualizado_por) REFERENCES public.usuarios(id);


--
-- Name: carga_contratacao carga_contratacao_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_contratacao
    ADD CONSTRAINT carga_contratacao_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas(id) ON DELETE CASCADE;


--
-- Name: carga_contratacao carga_contratacao_motorista_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_contratacao
    ADD CONSTRAINT carga_contratacao_motorista_id_fkey FOREIGN KEY (motorista_id) REFERENCES public.motoristas(id);


--
-- Name: carga_contratacao carga_contratacao_veiculo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_contratacao
    ADD CONSTRAINT carga_contratacao_veiculo_id_fkey FOREIGN KEY (veiculo_id) REFERENCES public.veiculos(id);


--
-- Name: carga_gr carga_gr_atualizado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_gr
    ADD CONSTRAINT carga_gr_atualizado_por_fkey FOREIGN KEY (atualizado_por) REFERENCES public.usuarios(id);


--
-- Name: carga_gr carga_gr_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_gr
    ADD CONSTRAINT carga_gr_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas(id) ON DELETE CASCADE;


--
-- Name: cargas_canceladas cargas_canceladas_cancelado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_canceladas
    ADD CONSTRAINT cargas_canceladas_cancelado_por_fkey FOREIGN KEY (cancelado_por) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: cargas_canceladas cargas_canceladas_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_canceladas
    ADD CONSTRAINT cargas_canceladas_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;


--
-- Name: cargas cargas_criado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas
    ADD CONSTRAINT cargas_criado_por_fkey FOREIGN KEY (criado_por) REFERENCES public.usuarios(id);


--
-- Name: cargas cargas_modulo_atual_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas
    ADD CONSTRAINT cargas_modulo_atual_id_fkey FOREIGN KEY (modulo_atual_id) REFERENCES public.modulos(id);


--
-- Name: cliente_contatos cliente_contatos_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente_contatos
    ADD CONSTRAINT cliente_contatos_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE CASCADE;


--
-- Name: carga_comercial fk_local_do_cliente; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carga_comercial
    ADD CONSTRAINT fk_local_do_cliente FOREIGN KEY (local_embarque_id, cliente_id) REFERENCES public.locais_embarque(id, cliente_id);


--
-- Name: locais_embarque locais_embarque_cidade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locais_embarque
    ADD CONSTRAINT locais_embarque_cidade_id_fkey FOREIGN KEY (cidade_id) REFERENCES public.cidades(id);


--
-- Name: locais_embarque locais_embarque_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locais_embarque
    ADD CONSTRAINT locais_embarque_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE RESTRICT;


--
-- Name: padroes_embarque padroes_embarque_local_embarque_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.padroes_embarque
    ADD CONSTRAINT padroes_embarque_local_embarque_id_fkey FOREIGN KEY (local_embarque_id) REFERENCES public.locais_embarque(id) ON DELETE CASCADE;


--
-- Name: usuario_modulo usuario_modulo_modulo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario_modulo
    ADD CONSTRAINT usuario_modulo_modulo_id_fkey FOREIGN KEY (modulo_id) REFERENCES public.modulos(id);


--
-- Name: usuario_modulo usuario_modulo_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario_modulo
    ADD CONSTRAINT usuario_modulo_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: veiculo_carretas veiculo_carretas_veiculo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculo_carretas
    ADD CONSTRAINT veiculo_carretas_veiculo_id_fkey FOREIGN KEY (veiculo_id) REFERENCES public.veiculos(id) ON DELETE CASCADE;


--
-- Name: veiculos veiculos_motorista_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculos
    ADD CONSTRAINT veiculos_motorista_id_fkey FOREIGN KEY (motorista_id) REFERENCES public.motoristas(id);


--
-- Name: veiculos veiculos_proprietario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.veiculos
    ADD CONSTRAINT veiculos_proprietario_id_fkey FOREIGN KEY (proprietario_id) REFERENCES public.proprietarios(id);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO kanban_app;


--
-- Name: TABLE auditoria; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.auditoria TO kanban_app;


--
-- Name: SEQUENCE auditoria_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.auditoria_id_seq TO kanban_app;


--
-- Name: TABLE carga_comercial; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.carga_comercial TO kanban_app;


--
-- Name: TABLE carga_contratacao; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.carga_contratacao TO kanban_app;


--
-- Name: TABLE carga_gr; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.carga_gr TO kanban_app;


--
-- Name: TABLE cargas; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cargas TO kanban_app;


--
-- Name: TABLE cargas_canceladas; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cargas_canceladas TO kanban_app;


--
-- Name: SEQUENCE cargas_canceladas_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.cargas_canceladas_id_seq TO kanban_app;


--
-- Name: SEQUENCE cargas_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.cargas_id_seq TO kanban_app;


--
-- Name: TABLE cidades; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cidades TO kanban_app;


--
-- Name: TABLE cliente_contatos; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cliente_contatos TO kanban_app;


--
-- Name: SEQUENCE cliente_contatos_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.cliente_contatos_id_seq TO kanban_app;


--
-- Name: TABLE clientes; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.clientes TO kanban_app;


--
-- Name: SEQUENCE clientes_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.clientes_id_seq TO kanban_app;


--
-- Name: TABLE codigos_verificacao; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.codigos_verificacao TO kanban_app;


--
-- Name: SEQUENCE codigos_verificacao_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.codigos_verificacao_id_seq TO kanban_app;


--
-- Name: TABLE locais_embarque; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.locais_embarque TO kanban_app;


--
-- Name: SEQUENCE locais_embarque_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.locais_embarque_id_seq TO kanban_app;


--
-- Name: TABLE mercadorias; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.mercadorias TO kanban_app;


--
-- Name: SEQUENCE mercadorias_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.mercadorias_id_seq TO kanban_app;


--
-- Name: TABLE modulos; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.modulos TO kanban_app;


--
-- Name: SEQUENCE modulos_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.modulos_id_seq TO kanban_app;


--
-- Name: TABLE motoristas; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.motoristas TO kanban_app;


--
-- Name: SEQUENCE motoristas_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.motoristas_id_seq TO kanban_app;


--
-- Name: TABLE padroes_embarque; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.padroes_embarque TO kanban_app;


--
-- Name: TABLE proprietarios; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.proprietarios TO kanban_app;


--
-- Name: SEQUENCE proprietarios_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.proprietarios_id_seq TO kanban_app;


--
-- Name: TABLE usuario_modulo; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.usuario_modulo TO kanban_app;


--
-- Name: TABLE usuarios; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.usuarios TO kanban_app;


--
-- Name: SEQUENCE usuarios_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.usuarios_id_seq TO kanban_app;


--
-- Name: TABLE usuarios_permitidos; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.usuarios_permitidos TO kanban_app;


--
-- Name: TABLE veiculo_carretas; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.veiculo_carretas TO kanban_app;


--
-- Name: SEQUENCE veiculo_carretas_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.veiculo_carretas_id_seq TO kanban_app;


--
-- Name: TABLE veiculos; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.veiculos TO kanban_app;


--
-- Name: SEQUENCE veiculos_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.veiculos_id_seq TO kanban_app;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT,USAGE ON SEQUENCES TO kanban_app;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT,INSERT,DELETE,UPDATE ON TABLES TO kanban_app;


--
-- PostgreSQL database dump complete
--

\unrestrict kanbanrtc


-- Dados fixos: módulos do fluxo.
--
-- PostgreSQL database dump
--

\restrict kanbanrtc

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: modulos; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.modulos (id, codigo, nome, ordem, habilitado) OVERRIDING SYSTEM VALUE VALUES (1, 'COMERCIAL', 'Comercial', 1, true);
INSERT INTO public.modulos (id, codigo, nome, ordem, habilitado) OVERRIDING SYSTEM VALUE VALUES (2, 'CONTRATACAO', 'Contratação', 2, false);
INSERT INTO public.modulos (id, codigo, nome, ordem, habilitado) OVERRIDING SYSTEM VALUE VALUES (3, 'GR', 'GR', 3, false);
INSERT INTO public.modulos (id, codigo, nome, ordem, habilitado) OVERRIDING SYSTEM VALUE VALUES (4, 'EMBARQUE', 'Embarque', 4, false);
INSERT INTO public.modulos (id, codigo, nome, ordem, habilitado) OVERRIDING SYSTEM VALUE VALUES (5, 'DOCUMENTAL', 'Documental', 5, false);


--
-- Name: modulos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.modulos_id_seq', 5, true);


--
-- PostgreSQL database dump complete
--

\unrestrict kanbanrtc

