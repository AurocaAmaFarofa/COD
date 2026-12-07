const express = require('express')
const db = require('../db')
const { exigirLogin } = require('../auth/sessao')
const { registrarAcao } = require('../auth/auditoria')
const { buscarCidades, buscarCidadePorId, rotuloCidade } = require('../cadastros/cidades')
const {
  ErroValidacao,
  exigir,
  texto,
  idValido,
  lerCpf,
  lerCnpj,
  lerTelefone,
  lerEmail,
  lerPlaca,
} = require('../cadastros/validacao')
const { tratar } = require('./tratarErros')

// Cadastros (RF09, RF10, RF11). Qualquer usuário logado pode consultar e alterar.
// Toda alteração fica na auditoria, na mesma transação da gravação.
const router = express.Router()

// Igual a web/src/config/veiculos.js e ao CHECK da tabela veiculos (db/008).
const TIPOS_CARROCERIA = [
  'Truck (sem carreta)',
  'Toco (sem carreta)',
  'Sider',
  'Graneleiro',
  'Grade Baixa',
  'Baú',
  'Baú Frigorífico',
  'Caçamba',
  'Prancha',
  'Porta-contêiner',
  'Tanque',
]
const SEM_CARRETA = new Set(['Truck (sem carreta)', 'Toco (sem carreta)'])
// Carroceria montada no próprio chassi do Truck/Toco (igual a web/src/config/veiculos.js e ao db/013).
const CARROCERIAS_TRUCK = ['Baú', 'Baú Frigorífico', 'Sider', 'Graneleiro', 'Grade Baixa', 'Caçamba', 'Tanque']
const MAX_CARRETAS = 3
const MAX_CONTATOS = 10
const MAX_LOCAIS = 50

const maiusculo = (valor) => valor.toLocaleUpperCase('pt-BR')
const formatarCnpj = (c) => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')
const formatarCpf = (c) => c.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')

function lerId(valor, mensagem = 'Registro não encontrado.') {
  const id = idValido(valor)
  exigir(id, mensagem, 404)
  return id
}

// Nomes de cliente, motorista e proprietário são sempre gravados em maiúsculas.
const lerNome = (valor) => maiusculo(texto(valor, 150))

// Exclusão: ?modo=inativar (padrão, o registro some das listas mas fica no banco)
// ou ?modo=excluir (apaga de vez).
function lerModo(valor) {
  const modo = String(valor ?? 'inativar')
  exigir(['inativar', 'excluir'].includes(modo), 'Modo de exclusão inválido.')
  return modo
}

function auditar(client, req, evento, entidade, entidadeId, antes, depois) {
  return registrarAcao(client, {
    admin: req.usuario,
    evento,
    entidade,
    entidadeId,
    ip: req.ip,
    antes,
    depois,
  })
}

// =====================================================================
// CIDADES (lista do IBGE)
// =====================================================================
router.get('/cidades', exigirLogin, tratar(async (req, res) => {
  try {
    res.json(await buscarCidades(texto(req.query.busca, 100)))
  } catch (error) {
    if (error instanceof ErroValidacao) throw error
    console.error('[cidades]', error.message)
    res.status(503).json({ erro: 'Não foi possível carregar a lista de cidades do IBGE. Tente novamente.' })
  }
}))

// =====================================================================
// CLIENTES (RF11)
// =====================================================================
const SQL_CLIENTES = `
  SELECT c.id, c.nome, c.cnpj, c.email, c.remetente, c.destinatario, c.template_padrao,
         COALESCE((SELECT json_agg(ct.telefone ORDER BY ct.ordem, ct.id)
                     FROM cliente_contatos ct WHERE ct.cliente_id = c.id), '[]') AS contatos,
         COALESCE((SELECT json_agg(json_build_object(
                            'id', l.id::text, 'nome', l.nome_local, 'cidade_id', ci.id,
                            'cidade', ci.nome, 'uf', ci.uf, 'padrao', p.descricao) ORDER BY l.id)
                     FROM locais_embarque l
                     JOIN cidades ci ON ci.id = l.cidade_id
                     LEFT JOIN padroes_embarque p ON p.local_embarque_id = l.id
                    WHERE l.cliente_id = c.id AND l.ativo), '[]') AS locais
    FROM clientes c`

function montarCliente(row) {
  return {
    id: String(row.id),
    nome: row.nome,
    cnpj: formatarCnpj(row.cnpj),
    email: row.email ?? '',
    remetente: row.remetente,
    destinatario: row.destinatario,
    template: row.template_padrao ?? '',
    contatos: row.contatos,
    locais: row.locais.map((local) => ({
      ...local,
      padrao: local.padrao ?? '',
      // Padrão do sistema para local: "NOME-CIDADE UF".
      descricao: `${local.nome}-${rotuloCidade({ nome: local.cidade, uf: local.uf })}`,
    })),
  }
}

async function buscarCliente(id, client = db) {
  const { rows } = await client.query(`${SQL_CLIENTES} WHERE c.id = $1 AND c.ativo`, [id])
  return rows[0] ? montarCliente(rows[0]) : null
}

async function lerCliente(corpo) {
  const nome = lerNome(corpo.nome)
  exigir(nome, 'Informe o nome do cliente.')
  const cnpj = lerCnpj(corpo.cnpj)
  const email = lerEmail(corpo.email)
  const remetente = corpo.remetente === true
  const destinatario = corpo.destinatario === true
  exigir(remetente || destinatario, 'Marque se o cliente é remetente, destinatário ou os dois.')
  const template = texto(corpo.template, 2000) || null

  const listaContatos = Array.isArray(corpo.contatos) ? corpo.contatos : []
  const contatos = [...new Set(listaContatos.map((valor) => lerTelefone(valor)).filter(Boolean))]
  exigir(contatos.length <= MAX_CONTATOS, `Cadastre no máximo ${MAX_CONTATOS} contatos.`)

  const listaLocais = Array.isArray(corpo.locais) ? corpo.locais : []
  exigir(listaLocais.length <= MAX_LOCAIS, `Cadastre no máximo ${MAX_LOCAIS} locais.`)
  const locais = []
  for (const item of listaLocais) {
    const nomeLocal = maiusculo(texto(item?.nome, 150))
    exigir(nomeLocal, 'Informe o nome de todos os locais de embarque.')
    exigir(!nomeLocal.includes('-'), `O nome do local "${nomeLocal}" não pode ter hífen: ele separa o nome da cidade.`)
    const cidade = await buscarCidadePorId(item?.cidade_id)
    exigir(cidade, `Escolha a cidade do local "${nomeLocal}" pela pesquisa de cidades.`)
    const chave = `${nomeLocal}|${cidade.id}`
    exigir(!locais.some((local) => local.chave === chave), `O local "${nomeLocal}-${rotuloCidade(cidade)}" está repetido.`)
    locais.push({
      chave,
      id: item?.id ? idValido(item.id) : null,
      nome: nomeLocal,
      cidadeId: cidade.id,
      padrao: texto(item?.padrao, 2000) || null,
    })
  }
  exigir(!remetente || locais.length, 'Cadastre ao menos um local de embarque para clientes remetentes.')

  return { nome, cnpj, email, remetente, destinatario, template, contatos, locais }
}

async function gravarContatos(client, clienteId, contatos) {
  await client.query('DELETE FROM cliente_contatos WHERE cliente_id = $1', [clienteId])
  for (const [indice, telefone] of contatos.entries()) {
    await client.query(
      'INSERT INTO cliente_contatos (cliente_id, telefone, ordem) VALUES ($1, $2, $3)',
      [clienteId, telefone, indice + 1],
    )
  }
}

async function gravarPadrao(client, localId, padrao) {
  // Cargas em andamento neste local passam a usar o padrão novo. As finalizadas
  // mantêm o padrão da época (histórico).
  await client.query(
    `UPDATE carga_comercial cc SET padrao_embarque_snapshot = $2
       FROM cargas c
      WHERE c.id = cc.carga_id AND c.status = 'ativa' AND cc.local_embarque_id = $1
        AND cc.padrao_embarque_snapshot IS DISTINCT FROM $2`,
    [localId, padrao],
  )
  if (padrao) {
    await client.query(
      `INSERT INTO padroes_embarque (local_embarque_id, descricao) VALUES ($1, $2)
       ON CONFLICT (local_embarque_id) DO UPDATE SET descricao = EXCLUDED.descricao, atualizado_em = now()`,
      [localId, padrao],
    )
  } else {
    await client.query('DELETE FROM padroes_embarque WHERE local_embarque_id = $1', [localId])
  }
}

// Atualiza, cria e remove locais. Local usado por alguma carga não pode sumir.
async function gravarLocais(client, clienteId, locais) {
  const { rows: atuais } = await client.query(
    'SELECT id::text AS id, nome_local FROM locais_embarque WHERE cliente_id = $1 AND ativo',
    [clienteId],
  )
  const idsAtuais = new Set(atuais.map((local) => local.id))
  const mantidos = new Set()

  for (const local of locais) {
    if (local.id && idsAtuais.has(local.id)) {
      await client.query(
        'UPDATE locais_embarque SET nome_local = $1, cidade_id = $2 WHERE id = $3',
        [local.nome, local.cidadeId, local.id],
      )
      mantidos.add(local.id)
      await gravarPadrao(client, local.id, local.padrao)
    } else {
      const { rows } = await client.query(
        'INSERT INTO locais_embarque (cliente_id, nome_local, cidade_id) VALUES ($1, $2, $3) RETURNING id::text AS id',
        [clienteId, local.nome, local.cidadeId],
      )
      await gravarPadrao(client, rows[0].id, local.padrao)
    }
  }

  for (const local of atuais.filter((item) => !mantidos.has(item.id))) {
    const { rows } = await client.query(
      'SELECT EXISTS (SELECT 1 FROM carga_comercial WHERE local_embarque_id = $1) AS em_uso',
      [local.id],
    )
    exigir(!rows[0].em_uso, `O local "${local.nome_local}" é usado por uma carga e não pode ser removido.`, 409)
    await client.query('DELETE FROM locais_embarque WHERE id = $1', [local.id])
  }
}

router.get('/clientes', exigirLogin, tratar(async (req, res) => {
  const { rows } = await db.query(`${SQL_CLIENTES} WHERE c.ativo ORDER BY c.nome`)
  res.json(rows.map(montarCliente))
}))

// CNPJ de um cliente inativo: o cadastro antigo é reativado com os dados novos.
router.post('/clientes', exigirLogin, tratar(async (req, res) => {
  const dados = await lerCliente(req.body ?? {})
  const resultado = await db.transacao(async (client) => {
    const { rows: existente } = await client.query('SELECT id, ativo FROM clientes WHERE cnpj = $1 FOR UPDATE', [dados.cnpj])
    exigir(!existente[0]?.ativo, 'Já existe um cliente com este CNPJ.', 409)
    let id = existente[0]?.id
    if (id) {
      await client.query(
        `UPDATE clientes SET nome = $1, email = $2, remetente = $3, destinatario = $4, template_padrao = $5,
                             ativo = TRUE, atualizado_em = now()
          WHERE id = $6`,
        [dados.nome, dados.email, dados.remetente, dados.destinatario, dados.template, id],
      )
    } else {
      const { rows } = await client.query(
        `INSERT INTO clientes (nome, cnpj, email, remetente, destinatario, template_padrao)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [dados.nome, dados.cnpj, dados.email, dados.remetente, dados.destinatario, dados.template],
      )
      id = rows[0].id
    }
    await gravarContatos(client, id, dados.contatos)
    await gravarLocais(client, id, dados.locais)
    const cliente = await buscarCliente(id, client)
    await auditar(client, req, existente[0] ? 'cliente_reativado' : 'cliente_criado', 'cliente', id, null, cliente)
    return { cliente, reativado: Boolean(existente[0]) }
  })
  res.status(201).json(resultado)
}))

// Inativar: some das listas, mas não pode estar em carga em andamento.
// Excluir: apaga de vez, só se nunca foi usado em carga (a carga perderia o cliente).
router.delete('/clientes/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Cliente não encontrado.')
  const modo = lerModo(req.query.modo)
  await db.transacao(async (client) => {
    const antes = await buscarCliente(id, client)
    exigir(antes, 'Cliente não encontrado.', 404)
    const { rows: [uso] } = await client.query(
      `SELECT count(*) FILTER (WHERE c.status = 'ativa')::int AS ativas, count(*)::int AS total
         FROM carga_comercial cc JOIN cargas c ON c.id = cc.carga_id
        WHERE cc.cliente_id = $1 OR cc.destinatario_id = $1`,
      [id],
    )
    exigir(!uso.ativas, `Este cliente está em ${uso.ativas} carga(s) em andamento e não pode ser excluído nem inativado.`, 409)
    if (modo === 'inativar') {
      await client.query('UPDATE clientes SET ativo = FALSE, atualizado_em = now() WHERE id = $1', [id])
    } else {
      exigir(!uso.total, 'Este cliente já foi usado em cargas: ele só pode ser inativado, para não apagar o histórico.', 409)
      await client.query('DELETE FROM locais_embarque WHERE cliente_id = $1', [id])
      await client.query('DELETE FROM clientes WHERE id = $1', [id])
    }
    await auditar(client, req, modo === 'inativar' ? 'cliente_inativado' : 'cliente_excluido', 'cliente', id, antes, null)
  })
  res.status(204).end()
}))

router.put('/clientes/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Cliente não encontrado.')
  const dados = await lerCliente(req.body ?? {})
  const cliente = await db.transacao(async (client) => {
    const antes = await buscarCliente(id, client)
    exigir(antes, 'Cliente não encontrado.', 404)
    if (!dados.remetente) {
      const { rows } = await client.query(
        `SELECT EXISTS (SELECT 1 FROM carga_comercial cc JOIN cargas c ON c.id = cc.carga_id
                         WHERE cc.cliente_id = $1 AND c.status = 'ativa') AS em_uso`,
        [id],
      )
      exigir(!rows[0].em_uso, 'Este cliente é remetente de cargas em andamento: mantenha a opção "Remetente" marcada.', 409)
    }
    if (!dados.destinatario) {
      const { rows } = await client.query(
        `SELECT EXISTS (SELECT 1 FROM carga_comercial cc JOIN cargas c ON c.id = cc.carga_id
                         WHERE cc.destinatario_id = $1 AND c.status = 'ativa') AS em_uso`,
        [id],
      )
      exigir(!rows[0].em_uso, 'Este cliente é destinatário de cargas em andamento: mantenha a opção "Destinatário" marcada.', 409)
    }
    await client.query(
      `UPDATE clientes SET nome = $1, cnpj = $2, email = $3, remetente = $4, destinatario = $5,
                           template_padrao = $6, atualizado_em = now()
        WHERE id = $7`,
      [dados.nome, dados.cnpj, dados.email, dados.remetente, dados.destinatario, dados.template, id],
    )
    await gravarContatos(client, id, dados.contatos)
    await gravarLocais(client, id, dados.locais)
    const depois = await buscarCliente(id, client)
    await auditar(client, req, 'cliente_alterado', 'cliente', id, antes, depois)
    return depois
  })
  res.json(cliente)
}))

// =====================================================================
// MERCADORIAS: só o nome (em maiúsculas, sem repetir).
// =====================================================================
const montarMercadoria = (row) => ({ id: String(row.id), nome: row.nome })

function lerMercadoria(corpo) {
  const nome = lerNome(corpo.nome)
  exigir(nome, 'Informe o nome da mercadoria.')
  return { nome }
}

async function mercadoriaComNome(client, nome, ignorarId = null) {
  const { rows } = await client.query(
    'SELECT id, ativo FROM mercadorias WHERE lower(nome) = lower($1) AND ($2::bigint IS NULL OR id <> $2) FOR UPDATE',
    [nome, ignorarId],
  )
  return rows[0] ?? null
}

router.get('/mercadorias', exigirLogin, tratar(async (req, res) => {
  const { rows } = await db.query('SELECT id, nome FROM mercadorias WHERE ativo ORDER BY nome')
  res.json(rows.map(montarMercadoria))
}))

// Nome de uma mercadoria inativa: o cadastro antigo é reativado.
router.post('/mercadorias', exigirLogin, tratar(async (req, res) => {
  const dados = lerMercadoria(req.body ?? {})
  const resultado = await db.transacao(async (client) => {
    const existente = await mercadoriaComNome(client, dados.nome)
    exigir(!existente?.ativo, 'Já existe uma mercadoria com este nome.', 409)
    const { rows } = existente
      ? await client.query(
        'UPDATE mercadorias SET nome = $1, ativo = TRUE, atualizado_em = now() WHERE id = $2 RETURNING id, nome',
        [dados.nome, existente.id],
      )
      : await client.query('INSERT INTO mercadorias (nome) VALUES ($1) RETURNING id, nome', [dados.nome])
    const mercadoria = montarMercadoria(rows[0])
    await auditar(client, req, existente ? 'mercadoria_reativada' : 'mercadoria_criada', 'mercadoria', mercadoria.id, null, mercadoria)
    return { mercadoria, reativado: Boolean(existente) }
  })
  res.status(201).json(resultado)
}))

router.put('/mercadorias/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Mercadoria não encontrada.')
  const dados = lerMercadoria(req.body ?? {})
  const mercadoria = await db.transacao(async (client) => {
    const { rows: atual } = await client.query('SELECT id, nome FROM mercadorias WHERE id = $1 AND ativo', [id])
    exigir(atual[0], 'Mercadoria não encontrada.', 404)
    const outra = await mercadoriaComNome(client, dados.nome, id)
    exigir(!outra, outra?.ativo
      ? 'Já existe uma mercadoria com este nome.'
      : 'Este nome pertence a uma mercadoria inativa. Cadastre-a como nova para reativá-la.', 409)
    const { rows } = await client.query(
      'UPDATE mercadorias SET nome = $1, atualizado_em = now() WHERE id = $2 RETURNING id, nome',
      [dados.nome, id],
    )
    const depois = montarMercadoria(rows[0])
    await auditar(client, req, 'mercadoria_alterada', 'mercadoria', id, montarMercadoria(atual[0]), depois)
    return depois
  })
  res.json(mercadoria)
}))

// Inativar: não pode estar em carga em andamento. Excluir: só se nunca foi usada em carga.
router.delete('/mercadorias/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Mercadoria não encontrada.')
  const modo = lerModo(req.query.modo)
  await db.transacao(async (client) => {
    const { rows: atual } = await client.query('SELECT id, nome FROM mercadorias WHERE id = $1 AND ativo', [id])
    exigir(atual[0], 'Mercadoria não encontrada.', 404)
    const { rows: [uso] } = await client.query(
      `SELECT count(*) FILTER (WHERE c.status = 'ativa')::int AS ativas, count(*)::int AS total
         FROM carga_comercial cc JOIN cargas c ON c.id = cc.carga_id
        WHERE cc.mercadoria_id = $1`,
      [id],
    )
    exigir(!uso.ativas, `Esta mercadoria está em ${uso.ativas} carga(s) em andamento e não pode ser excluída nem inativada.`, 409)
    if (modo === 'inativar') {
      await client.query('UPDATE mercadorias SET ativo = FALSE, atualizado_em = now() WHERE id = $1', [id])
    } else {
      exigir(!uso.total, 'Esta mercadoria já foi usada em cargas: ela só pode ser inativada, para não apagar o histórico.', 409)
      await client.query('DELETE FROM mercadorias WHERE id = $1', [id])
    }
    await auditar(client, req, modo === 'inativar' ? 'mercadoria_inativada' : 'mercadoria_excluida', 'mercadoria', id, montarMercadoria(atual[0]), null)
  })
  res.status(204).end()
}))

// =====================================================================
// PROPRIETÁRIOS
// =====================================================================
function montarProprietario(row) {
  return { id: String(row.id), codigo: row.codigo, nome: row.nome }
}

function lerProprietario(corpo) {
  const codigo = texto(corpo.codigo, 30)
  exigir(codigo, 'Informe o Código ATUA do proprietário.')
  const nome = lerNome(corpo.nome)
  exigir(nome, 'Informe o nome do proprietário.')
  return { codigo, nome }
}

// Outro proprietário (ativo ou não) com o mesmo Código ATUA, sem diferenciar maiúsculas.
async function donoDoCodigo(client, codigo, ignorarId = null) {
  const { rows } = await client.query(
    'SELECT id, ativo FROM proprietarios WHERE lower(codigo) = lower($1) AND ($2::bigint IS NULL OR id <> $2) FOR UPDATE',
    [codigo, ignorarId],
  )
  return rows[0] ?? null
}

router.get('/proprietarios', exigirLogin, tratar(async (req, res) => {
  const { rows } = await db.query('SELECT id, codigo, nome FROM proprietarios WHERE ativo ORDER BY nome')
  res.json(rows.map(montarProprietario))
}))

// Código ATUA de um proprietário inativo: o cadastro antigo é reativado com os dados novos.
router.post('/proprietarios', exigirLogin, tratar(async (req, res) => {
  const dados = lerProprietario(req.body ?? {})
  const resultado = await db.transacao(async (client) => {
    const existente = await donoDoCodigo(client, dados.codigo)
    exigir(!existente?.ativo, 'Já existe um proprietário com este Código ATUA.', 409)
    const { rows } = existente
      ? await client.query(
        `UPDATE proprietarios SET codigo = $1, nome = $2, ativo = TRUE, atualizado_em = now()
          WHERE id = $3 RETURNING id, codigo, nome`,
        [dados.codigo, dados.nome, existente.id],
      )
      : await client.query(
        'INSERT INTO proprietarios (codigo, nome) VALUES ($1, $2) RETURNING id, codigo, nome',
        [dados.codigo, dados.nome],
      )
    const proprietario = montarProprietario(rows[0])
    await auditar(client, req, existente ? 'proprietario_reativado' : 'proprietario_criado', 'proprietario', proprietario.id, null, proprietario)
    return { proprietario, reativado: Boolean(existente) }
  })
  res.status(201).json(resultado)
}))

// Inativar ou excluir: os caminhões dele ficam sem proprietário nos dois casos.
router.delete('/proprietarios/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Proprietário não encontrado.')
  const modo = lerModo(req.query.modo)
  await db.transacao(async (client) => {
    const { rows: atual } = await client.query('SELECT id, codigo, nome FROM proprietarios WHERE id = $1 AND ativo', [id])
    exigir(atual[0], 'Proprietário não encontrado.', 404)
    await client.query('UPDATE veiculos SET proprietario_id = NULL, atualizado_em = now() WHERE proprietario_id = $1', [id])
    await client.query(
      modo === 'inativar'
        ? 'UPDATE proprietarios SET ativo = FALSE, atualizado_em = now() WHERE id = $1'
        : 'DELETE FROM proprietarios WHERE id = $1',
      [id],
    )
    await auditar(client, req, modo === 'inativar' ? 'proprietario_inativado' : 'proprietario_excluido', 'proprietario', id, montarProprietario(atual[0]), null)
  })
  res.status(204).end()
}))

router.put('/proprietarios/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Proprietário não encontrado.')
  const dados = lerProprietario(req.body ?? {})
  const proprietario = await db.transacao(async (client) => {
    const { rows: atual } = await client.query('SELECT id, codigo, nome FROM proprietarios WHERE id = $1 AND ativo', [id])
    exigir(atual[0], 'Proprietário não encontrado.', 404)
    const outro = await donoDoCodigo(client, dados.codigo, id)
    exigir(!outro, outro?.ativo
      ? 'Já existe um proprietário com este Código ATUA.'
      : 'Este Código ATUA pertence a um proprietário inativo. Cadastre-o como novo para reativá-lo.', 409)
    const { rows } = await client.query(
      'UPDATE proprietarios SET codigo = $1, nome = $2, atualizado_em = now() WHERE id = $3 RETURNING id, codigo, nome',
      [dados.codigo, dados.nome, id],
    )
    const depois = montarProprietario(rows[0])
    await auditar(client, req, 'proprietario_alterado', 'proprietario', id, montarProprietario(atual[0]), depois)
    return depois
  })
  res.json(proprietario)
}))

// =====================================================================
// MOTORISTAS (RF09). Exclusão: inativar ou apagar de vez.
// =====================================================================
const SQL_MOTORISTAS = `
  SELECT m.id, m.nome, m.cpf, m.telefone, m.codigo_atua, v.id AS veiculo_id, v.placa_cavalo
    FROM motoristas m
    LEFT JOIN veiculos v ON v.motorista_id = m.id AND v.ativo`

function montarMotorista(row) {
  return {
    id: String(row.id),
    nome: row.nome,
    cpf: formatarCpf(row.cpf),
    telefone: row.telefone ?? '',
    // Vazio nos motoristas cadastrados antes do db/014 (o sistema pede na próxima edição).
    codigo_atua: row.codigo_atua ?? '',
    veiculo: row.veiculo_id ? { id: String(row.veiculo_id), placa_cavalo: row.placa_cavalo } : null,
  }
}

async function buscarMotorista(id, client = db) {
  const { rows } = await client.query(`${SQL_MOTORISTAS} WHERE m.id = $1 AND m.ativo`, [id])
  return rows[0] ? montarMotorista(rows[0]) : null
}

function lerMotorista(corpo) {
  const nome = lerNome(corpo.nome)
  exigir(nome, 'Informe o nome do motorista.')
  const codigoAtua = texto(corpo.codigo_atua, 30)
  exigir(codigoAtua, 'Informe o Código ATUA do motorista.')
  return { nome, cpf: lerCpf(corpo.cpf), telefone: lerTelefone(corpo.telefone), codigoAtua }
}

// O Código ATUA não repete entre motoristas (nem com um inativo, que pode ser reativado).
async function conferirCodigoAtua(client, codigo, ignorarId = null) {
  const { rows } = await client.query(
    'SELECT ativo FROM motoristas WHERE lower(codigo_atua) = lower($1) AND ($2::bigint IS NULL OR id <> $2)',
    [codigo, ignorarId],
  )
  exigir(!rows.length, rows[0]?.ativo
    ? 'Já existe um motorista com este Código ATUA.'
    : 'Este Código ATUA pertence a um motorista inativo.', 409)
}

router.get('/motoristas', exigirLogin, tratar(async (req, res) => {
  const { rows } = await db.query(`${SQL_MOTORISTAS} WHERE m.ativo ORDER BY m.nome`)
  res.json(rows.map(montarMotorista))
}))

// CPF de um motorista inativo: o cadastro antigo é reativado com os dados novos.
router.post('/motoristas', exigirLogin, tratar(async (req, res) => {
  const dados = lerMotorista(req.body ?? {})
  const resultado = await db.transacao(async (client) => {
    const { rows: existente } = await client.query('SELECT id, ativo FROM motoristas WHERE cpf = $1 FOR UPDATE', [dados.cpf])
    let id
    if (existente[0]) {
      exigir(!existente[0].ativo, 'Já existe um motorista com este CPF.', 409)
      id = existente[0].id
      await conferirCodigoAtua(client, dados.codigoAtua, id)
      await client.query(
        'UPDATE motoristas SET nome = $1, telefone = $2, codigo_atua = $3, ativo = TRUE, atualizado_em = now() WHERE id = $4',
        [dados.nome, dados.telefone, dados.codigoAtua, id],
      )
    } else {
      await conferirCodigoAtua(client, dados.codigoAtua)
      const { rows } = await client.query(
        'INSERT INTO motoristas (nome, cpf, telefone, codigo_atua) VALUES ($1, $2, $3, $4) RETURNING id',
        [dados.nome, dados.cpf, dados.telefone, dados.codigoAtua],
      )
      id = rows[0].id
    }
    const motorista = await buscarMotorista(id, client)
    await auditar(client, req, existente[0] ? 'motorista_reativado' : 'motorista_criado', 'motorista', id, null, motorista)
    return { motorista, reativado: Boolean(existente[0]) }
  })
  res.status(201).json(resultado)
}))

router.put('/motoristas/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Motorista não encontrado.')
  const dados = lerMotorista(req.body ?? {})
  const motorista = await db.transacao(async (client) => {
    const antes = await buscarMotorista(id, client)
    exigir(antes, 'Motorista não encontrado.', 404)
    await conferirCodigoAtua(client, dados.codigoAtua, id)
    await client.query(
      'UPDATE motoristas SET nome = $1, cpf = $2, telefone = $3, codigo_atua = $4, atualizado_em = now() WHERE id = $5',
      [dados.nome, dados.cpf, dados.telefone, dados.codigoAtua, id],
    )
    const depois = await buscarMotorista(id, client)
    await auditar(client, req, 'motorista_alterado', 'motorista', id, antes, depois)
    return depois
  })
  res.json(motorista)
}))

// Inativar ou excluir: nos dois casos o motorista sai do caminhão em que estava.
router.delete('/motoristas/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Motorista não encontrado.')
  const modo = lerModo(req.query.modo)
  await db.transacao(async (client) => {
    const antes = await buscarMotorista(id, client)
    exigir(antes, 'Motorista não encontrado.', 404)
    await client.query('UPDATE veiculos SET motorista_id = NULL, atualizado_em = now() WHERE motorista_id = $1', [id])
    await client.query(
      modo === 'inativar'
        ? 'UPDATE motoristas SET ativo = FALSE, atualizado_em = now() WHERE id = $1'
        : 'DELETE FROM motoristas WHERE id = $1',
      [id],
    )
    await auditar(client, req, modo === 'inativar' ? 'motorista_inativado' : 'motorista_excluido', 'motorista', id, antes, null)
  })
  res.status(204).end()
}))

// =====================================================================
// VEÍCULOS (RF10): cavalo + 0 a 3 carretas, 1 motorista por veículo.
// =====================================================================
const SQL_VEICULOS = `
  SELECT v.id, v.placa_cavalo, v.tipo_carroceria, v.carroceria_truck, v.eixos, v.eixos_cavalo,
         p.id AS proprietario_id, p.codigo AS proprietario_codigo, p.nome AS proprietario_nome,
         m.id AS motorista_id, m.nome AS motorista_nome, m.cpf AS motorista_cpf,
         COALESCE((SELECT json_agg(json_build_object('placa', vc.placa, 'eixos', vc.eixos, 'tipo', vc.tipo) ORDER BY vc.ordem)
                     FROM veiculo_carretas vc WHERE vc.veiculo_id = v.id), '[]') AS carretas
    FROM veiculos v
    LEFT JOIN proprietarios p ON p.id = v.proprietario_id
    LEFT JOIN motoristas m ON m.id = v.motorista_id`

function montarVeiculo(row) {
  return {
    id: String(row.id),
    placa_cavalo: row.placa_cavalo,
    tipo_carroceria: row.tipo_carroceria,
    // Só em Truck/Toco; vazio nos cadastros feitos antes do db/013.
    carroceria_truck: row.carroceria_truck,
    eixos: row.eixos,
    // Vazio em Truck/Toco e nos cadastros feitos antes do db/010.
    eixos_cavalo: row.eixos_cavalo,
    proprietario: row.proprietario_id
      ? { id: String(row.proprietario_id), codigo: row.proprietario_codigo, nome: row.proprietario_nome }
      : null,
    motorista: row.motorista_id
      ? { id: String(row.motorista_id), nome: row.motorista_nome, cpf: formatarCpf(row.motorista_cpf) }
      : null,
    carretas: row.carretas,
  }
}

async function buscarVeiculo(id, client = db) {
  const { rows } = await client.query(`${SQL_VEICULOS} WHERE v.id = $1 AND v.ativo`, [id])
  return rows[0] ? montarVeiculo(rows[0]) : null
}

async function lerVeiculo(corpo, client) {
  const placaCavalo = lerPlaca(corpo.placa_cavalo, 'placa do cavalo')
  const tipoCarroceria = String(corpo.tipo_carroceria ?? '')
  exigir(TIPOS_CARROCERIA.includes(tipoCarroceria), 'Escolha o tipo de carroceria.')

  let proprietarioId = null
  if (corpo.proprietario_id) {
    proprietarioId = idValido(corpo.proprietario_id)
    const { rows } = proprietarioId
      ? await client.query('SELECT 1 FROM proprietarios WHERE id = $1 AND ativo', [proprietarioId])
      : { rows: [] }
    exigir(rows.length, 'Proprietário não encontrado.')
  }

  let motoristaId = null
  if (corpo.motorista_id) {
    motoristaId = idValido(corpo.motorista_id)
    const { rows } = motoristaId
      ? await client.query('SELECT 1 FROM motoristas WHERE id = $1 AND ativo', [motoristaId])
      : { rows: [] }
    exigir(rows.length, 'Motorista não encontrado.')
  }

  // Carretas: [{ placa, eixos, tipo }]. Linhas totalmente vazias do formulário são ignoradas.
  const lista = (Array.isArray(corpo.carretas) ? corpo.carretas : [])
    .map((item) => (item && typeof item === 'object' ? item : { placa: item }))
    .filter((item) => String(item.placa ?? '').trim() || String(item.eixos ?? '').trim())
  exigir(lista.length <= MAX_CARRETAS, `Cadastre no máximo ${MAX_CARRETAS} carretas.`)
  exigir(!SEM_CARRETA.has(tipoCarroceria) || !lista.length, `Veículo do tipo "${tipoCarroceria}" não leva carreta.`)
  // Com 3 placas, a do meio pode ser um dolly (tipo 'dolly'); nos outros casos, tudo é carreta.
  const carretas = lista.map((item, indice) => {
    const tipo = item.tipo === 'dolly' ? 'dolly' : 'carreta'
    exigir(tipo === 'carreta' || (lista.length === 3 && indice === 1), 'Só a placa do meio, com 3 placas, pode ser um dolly.')
    const nome = tipo === 'dolly' ? 'do dolly' : `da carreta ${indice + 1}`
    const placa = lerPlaca(item.placa, `placa ${nome}`)
    const maximo = tipo === 'dolly' ? 3 : 5
    const eixosCarreta = Number(item.eixos)
    exigir(Number.isInteger(eixosCarreta) && eixosCarreta >= 1 && eixosCarreta <= maximo, `Informe os eixos ${nome} (de 1 a ${maximo}).`)
    return { placa, eixos: eixosCarreta, tipo }
  })
  const placas = carretas.map((item) => item.placa)
  exigir(new Set(placas).size === placas.length, 'Há placas de carreta repetidas.')
  exigir(!placas.includes(placaCavalo), 'A placa da carreta não pode ser igual à do cavalo.')

  // Truck/Toco: carroceria própria e só o total de eixos (Toco tem sempre 2; Truck, de 3 a 5).
  // Os outros: eixos do cavalo + de cada carreta, e o total é a soma.
  let eixos
  let eixosCavalo = null
  let carroceriaTruck = null
  if (SEM_CARRETA.has(tipoCarroceria)) {
    carroceriaTruck = String(corpo.carroceria_truck ?? '')
    exigir(CARROCERIAS_TRUCK.includes(carroceriaTruck), 'Escolha a carroceria do truck.')
    if (tipoCarroceria === 'Toco (sem carreta)') {
      eixos = 2
    } else {
      eixos = Number(corpo.eixos)
      exigir(Number.isInteger(eixos) && eixos >= 3 && eixos <= 5, 'Informe o total de eixos (de 3 a 5).')
    }
  } else {
    eixosCavalo = Number(corpo.eixos_cavalo)
    exigir(Number.isInteger(eixosCavalo) && eixosCavalo >= 2 && eixosCavalo <= 4, 'Informe os eixos do cavalo (de 2 a 4).')
    eixos = eixosCavalo + carretas.reduce((soma, item) => soma + item.eixos, 0)
    exigir(eixos <= 12, `O conjunto ficou com ${eixos} eixos; o máximo é 12.`)
  }

  return { placaCavalo, tipoCarroceria, carroceriaTruck, eixos, eixosCavalo, proprietarioId, motoristaId, carretas }
}

// Vínculo 1 para 1: o motorista sai do veículo em que estava antes (anotação do REQUIREMENTS).
// O motorista anterior deste veículo é trocado pelo novo no UPDATE/INSERT.
async function soltarMotorista(client, motoristaId, veiculoId) {
  if (!motoristaId) return
  await client.query(
    'UPDATE veiculos SET motorista_id = NULL, atualizado_em = now() WHERE motorista_id = $1 AND id IS DISTINCT FROM $2',
    [motoristaId, veiculoId],
  )
}

async function gravarCarretas(client, veiculoId, carretas) {
  await client.query('DELETE FROM veiculo_carretas WHERE veiculo_id = $1', [veiculoId])
  for (const [indice, { placa, eixos, tipo }] of carretas.entries()) {
    const { rows } = await client.query(
      `SELECT v.placa_cavalo, v.ativo FROM veiculo_carretas vc JOIN veiculos v ON v.id = vc.veiculo_id
        WHERE vc.placa = $1`,
      [placa],
    )
    if (rows[0]) {
      exigir(!rows[0].ativo, `A carreta ${placa} já está no veículo ${rows[0].placa_cavalo}.`, 409)
      // Carreta de um veículo inativo pode ser reaproveitada.
      await client.query('DELETE FROM veiculo_carretas WHERE placa = $1', [placa])
    }
    await client.query(
      'INSERT INTO veiculo_carretas (veiculo_id, placa, ordem, eixos, tipo) VALUES ($1, $2, $3, $4, $5)',
      [veiculoId, placa, indice + 1, eixos, tipo],
    )
  }
}

router.get('/veiculos', exigirLogin, tratar(async (req, res) => {
  const { rows } = await db.query(`${SQL_VEICULOS} WHERE v.ativo ORDER BY v.placa_cavalo`)
  res.json(rows.map(montarVeiculo))
}))

// Placa de um veículo inativo: o cadastro antigo é reativado com os dados novos.
router.post('/veiculos', exigirLogin, tratar(async (req, res) => {
  const resultado = await db.transacao(async (client) => {
    const dados = await lerVeiculo(req.body ?? {}, client)
    const { rows: existente } = await client.query(
      'SELECT id, ativo FROM veiculos WHERE placa_cavalo = $1 FOR UPDATE',
      [dados.placaCavalo],
    )
    exigir(!existente[0]?.ativo, 'Já existe um veículo com esta placa de cavalo.', 409)
    const idExistente = existente[0]?.id ?? null
    await soltarMotorista(client, dados.motoristaId, idExistente)

    let id = idExistente
    if (id) {
      await client.query(
        `UPDATE veiculos SET tipo_carroceria = $1, eixos = $2, proprietario_id = $3, motorista_id = $4,
                             eixos_cavalo = $6, carroceria_truck = $7, ativo = TRUE, atualizado_em = now()
          WHERE id = $5`,
        [dados.tipoCarroceria, dados.eixos, dados.proprietarioId, dados.motoristaId, id, dados.eixosCavalo, dados.carroceriaTruck],
      )
    } else {
      const { rows } = await client.query(
        `INSERT INTO veiculos (placa_cavalo, tipo_carroceria, eixos, proprietario_id, motorista_id, eixos_cavalo, carroceria_truck)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [dados.placaCavalo, dados.tipoCarroceria, dados.eixos, dados.proprietarioId, dados.motoristaId, dados.eixosCavalo, dados.carroceriaTruck],
      )
      id = rows[0].id
    }
    await gravarCarretas(client, id, dados.carretas)
    const veiculo = await buscarVeiculo(id, client)
    await auditar(client, req, idExistente ? 'veiculo_reativado' : 'veiculo_criado', 'veiculo', id, null, veiculo)
    return { veiculo, reativado: Boolean(idExistente) }
  })
  res.status(201).json(resultado)
}))

router.put('/veiculos/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Veículo não encontrado.')
  const veiculo = await db.transacao(async (client) => {
    const antes = await buscarVeiculo(id, client)
    exigir(antes, 'Veículo não encontrado.', 404)
    const dados = await lerVeiculo(req.body ?? {}, client)
    const { rows: outro } = await client.query(
      'SELECT id, ativo FROM veiculos WHERE placa_cavalo = $1 AND id <> $2',
      [dados.placaCavalo, id],
    )
    exigir(!outro[0], outro[0]?.ativo
      ? 'Já existe um veículo com esta placa de cavalo.'
      : 'Esta placa pertence a um veículo inativo. Cadastre-a como novo veículo para reativá-lo.', 409)
    await soltarMotorista(client, dados.motoristaId, id)
    await client.query(
      `UPDATE veiculos SET placa_cavalo = $1, tipo_carroceria = $2, eixos = $3, proprietario_id = $4,
                           motorista_id = $5, eixos_cavalo = $7, carroceria_truck = $8, atualizado_em = now()
        WHERE id = $6`,
      [dados.placaCavalo, dados.tipoCarroceria, dados.eixos, dados.proprietarioId, dados.motoristaId, id, dados.eixosCavalo, dados.carroceriaTruck],
    )
    await gravarCarretas(client, id, dados.carretas)
    const depois = await buscarVeiculo(id, client)
    await auditar(client, req, 'veiculo_alterado', 'veiculo', id, antes, depois)
    return depois
  })
  res.json(veiculo)
}))

router.delete('/veiculos/:id', exigirLogin, tratar(async (req, res) => {
  const id = lerId(req.params.id, 'Veículo não encontrado.')
  const modo = lerModo(req.query.modo)
  await db.transacao(async (client) => {
    const antes = await buscarVeiculo(id, client)
    exigir(antes, 'Veículo não encontrado.', 404)
    // Excluir apaga também as carretas (ON DELETE CASCADE).
    await client.query(
      modo === 'inativar'
        ? 'UPDATE veiculos SET ativo = FALSE, motorista_id = NULL, atualizado_em = now() WHERE id = $1'
        : 'DELETE FROM veiculos WHERE id = $1',
      [id],
    )
    await auditar(client, req, modo === 'inativar' ? 'veiculo_inativado' : 'veiculo_excluido', 'veiculo', id, antes, null)
  })
  res.status(204).end()
}))

module.exports = router
