// Gera o dump_postgresql.sql: a estrutura do banco e a lista de módulos, sem dados de operação.
// Uso: npm run dump   (lê o DATABASE_URL do .env)
// Se o pg_dump não estiver no PATH, defina PG_DUMP com o caminho completo dele.
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const raiz = path.join(__dirname, '..')
require('dotenv').config({ path: path.join(raiz, '.env'), quiet: true })

const CABECALHO = `-- =====================================================================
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
`

function localizarPgDump() {
  if (process.env.PG_DUMP) return process.env.PG_DUMP
  const base = 'C:\\Program Files\\PostgreSQL'
  if (process.platform === 'win32' && fs.existsSync(base)) {
    const versoes = fs.readdirSync(base).sort((a, b) => Number(b) - Number(a))
    for (const versao of versoes) {
      const caminho = path.join(base, versao, 'bin', 'pg_dump.exe')
      if (fs.existsSync(caminho)) return caminho
    }
  }
  return 'pg_dump'
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL não definida no .env')
const url = new URL(process.env.DATABASE_URL.replace(/^jdbc:/, ''))

// A senha vai por variável de ambiente, para não aparecer na linha de comando.
const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username) || url.searchParams.get('user'),
  PGPASSWORD: decodeURIComponent(url.password) || url.searchParams.get('password') || '',
  PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  PGCLIENTENCODING: 'UTF8',
}

const pgDump = localizarPgDump()
const rodar = (...args) =>
  execFileSync(pgDump, ['--no-password', '--no-owner', ...args], { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

// O pg_dump grava um código aleatório em \restrict a cada execução; um valor fixo
// evita que o arquivo mude no Git sem o banco ter mudado.
const FIXO = '--restrict-key=kanbanrtc'

const conteudo = [
  CABECALHO,
  rodar(FIXO, '--schema-only'),
  '-- Dados fixos: módulos do fluxo.',
  rodar(FIXO, '--data-only', '--column-inserts', '--table=public.modulos'),
].join('\n').replace(/\r\n/g, '\n')

fs.writeFileSync(path.join(raiz, 'dump_postgresql.sql'), conteudo)
console.log('dump_postgresql.sql atualizado.')
