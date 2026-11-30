const db = require('../db')
const { normalizarBusca } = require('./validacao')

// Lista oficial de municípios (API pública e gratuita do IBGE, sem chave).
// Baixada uma vez e guardada na tabela "cidades": depois disso o sistema não depende
// mais do IBGE para pesquisar nem para validar os locais de embarque.
const URL_IBGE = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado'

let carregando = null

async function baixarDoIbge() {
  const resposta = await fetch(URL_IBGE, { signal: AbortSignal.timeout(30000) })
  if (!resposta.ok) throw new Error(`IBGE respondeu ${resposta.status}`)
  const lista = await resposta.json()
  const cidades = lista
    .map((item) => ({ id: Number(item['municipio-id']), nome: item['municipio-nome'], uf: item['UF-sigla'] }))
    .filter((item) => Number.isInteger(item.id) && item.nome && /^[A-Z]{2}$/.test(item.uf ?? ''))
  if (cidades.length < 5000) throw new Error(`lista do IBGE incompleta (${cidades.length} cidades)`)

  await db.query(
    `INSERT INTO cidades (id, nome, uf, nome_busca)
     SELECT * FROM unnest($1::int[], $2::text[], $3::text[], $4::text[])
     ON CONFLICT (id) DO UPDATE SET nome = EXCLUDED.nome, uf = EXCLUDED.uf, nome_busca = EXCLUDED.nome_busca`,
    [
      cidades.map((c) => c.id),
      cidades.map((c) => c.nome),
      cidades.map((c) => c.uf),
      cidades.map((c) => normalizarBusca(c.nome)),
    ],
  )
  console.log(`[cidades] ${cidades.length} municípios carregados do IBGE.`)
}

// Garante que a tabela está preenchida. Pedidos simultâneos esperam o mesmo download.
async function garantirCidades() {
  const { rows } = await db.query('SELECT EXISTS (SELECT 1 FROM cidades) AS tem')
  if (rows[0].tem) return
  carregando ??= baixarDoIbge().finally(() => {
    carregando = null
  })
  await carregando
}

// Formato do sistema: "CIDADE UF", em maiúsculas.
const rotuloCidade = (cidade) => `${cidade.nome.toLocaleUpperCase('pt-BR')} ${cidade.uf}`

// Busca por trecho do nome; "porto velho ro" também filtra pela UF no final.
const escaparLike = (valor) => valor.replace(/[\\%_]/g, (c) => `\\${c}`)

async function consultar(nome, uf, limite) {
  const { rows } = await db.query(
    `SELECT id, nome, uf FROM cidades
      WHERE nome_busca LIKE $1 AND ($2::char(2) IS NULL OR uf = $2)
      ORDER BY (nome_busca LIKE $3) DESC, nome, uf
      LIMIT $4`,
    [`%${escaparLike(nome)}%`, uf, `${escaparLike(nome)}%`, limite],
  )
  return rows
}

async function buscarCidades(termo, limite = 50) {
  await garantirCidades()
  const busca = normalizarBusca(termo).replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim()
  if (busca.length < 2) return []

  let rows = []
  const comUf = busca.match(/^(.*\S)\s+([a-z]{2})$/)
  if (comUf) rows = await consultar(comUf[1], comUf[2].toUpperCase(), limite)
  // Sem UF no final (ou a UF não bateu): as duas letras podem ser parte do nome.
  if (!rows.length) rows = await consultar(busca, null, limite)
  return rows.map((cidade) => ({ id: cidade.id, nome: cidade.nome, uf: cidade.uf, rotulo: rotuloCidade(cidade) }))
}

async function buscarCidadePorId(id, client = db) {
  if (!Number.isInteger(Number(id))) return null
  await garantirCidades()
  const { rows } = await client.query('SELECT id, nome, uf FROM cidades WHERE id = $1', [Number(id)])
  return rows[0] ?? null
}

module.exports = { garantirCidades, buscarCidades, buscarCidadePorId, rotuloCidade }
