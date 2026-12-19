-- =====================================================================
-- Arquivo: db/005_papel_aplicacao.sql
-- Projeto: Kanban de Cargas
-- Banco: PostgreSQL
-- Descrição: usuário próprio do back-end, com o mínimo de permissões.
--   O back-end deixa de entrar como "postgres" (superusuário). Assim, uma falha futura
--   na aplicação não consegue apagar tabelas, desligar os triggers da auditoria nem
--   executar comandos no servidor (COPY ... FROM PROGRAM).
--
-- Como usar (rodar como postgres, no MESMO banco da aplicação):
--   1. Rode este arquivo inteiro.
--   2. Defina a senha do novo usuário (troque o texto abaixo por uma senha forte):
--        ALTER ROLE kanban_app PASSWORD 'troque-por-uma-senha-forte';
--   3. No .env, troque a DATABASE_URL para entrar com ele:
--        DATABASE_URL=postgresql://kanban_app:<senha>@localhost:5432/<banco>
--   4. As migrations (001, 002, ...) continuam sendo rodadas como postgres.
--
-- Pode ser executado mais de uma vez. Rodar depois do 004.
-- =====================================================================

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kanban_app') THEN
        -- Sem senha até o passo 2: enquanto isso ninguém consegue entrar com ele.
        CREATE ROLE kanban_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;
END
$$;

-- Acesso ao banco atual e ao schema public, sem poder criar objetos.
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO kanban_app', current_database());
END
$$;
GRANT USAGE ON SCHEMA public TO kanban_app;
-- No PostgreSQL 15+ ninguém além do dono cria tabelas no schema public. Em versões
-- antigas, rode também (afeta outros sistemas que usem este mesmo banco):
--   REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Tabelas da operação: ler e gravar dados, sem alterar estrutura.
GRANT SELECT, INSERT, UPDATE, DELETE ON
    usuarios, modulos, usuario_modulo, usuarios_permitidos,
    clientes, locais_embarque, padroes_embarque, cargas, carga_comercial
TO kanban_app;

-- Auditoria: só registra e lê. Sem UPDATE, DELETE ou TRUNCATE, e sem ser dono da
-- tabela, o app não consegue desligar os triggers que deixam o log imutável.
REVOKE ALL ON auditoria FROM kanban_app;
GRANT SELECT, INSERT ON auditoria TO kanban_app;

-- Colunas de id (IDENTITY) usam sequências por baixo.
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kanban_app;

-- Tabelas novas criadas pelo postgres nas próximas migrations já nascem acessíveis
-- (leitura e escrita). Se for outra tabela de log, revogue UPDATE/DELETE nela.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO kanban_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO kanban_app;

COMMIT;
