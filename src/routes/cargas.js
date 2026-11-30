const express = require('express')
const db = require('../db')
const { exigirLogin } = require('../auth/sessao')
const { registrarAcao } = require('../auth/auditoria')
const { exigir, texto, idValido } = require('../cadastros/validacao')
const { tratar } = require('./tratarErros')

// Cargas: só os campos do Comercial existem por enquanto (RF03).
// Toda regra de permissão é repetida aqui, independente do que o front mostra (RF02, RN02, RN08).
const router = express.Router()
router.use(exigirLogin)

// Módulos que aparecem no quadro, em ordem (igual a web/src/config/modulos.js).
const FLUXO = ['comercial', 'contratacao']

// Campos do Comercial: nome no front -> coluna no banco, tipo e se é obrigatório
// (igual a web/src/config/camposObrigatoriosCarga.js).
const CAMPOS = {
  cliente_id: { coluna: 'cliente_id', tipo: 'id', obrigatorio: true, rotulo: 'Cliente' },
  local_embarque_id: { coluna: 'local_embarque_id', tipo: 'id', obrigatorio: true, rotulo: 'Local de embarque' },
  destinatario_id: { coluna: 'destinatario_id', tipo: 'id', obrigatorio: true, rotulo: 'Destinatário' },
  mercadoria_id: { coluna: 'mercadoria_id', tipo: 'id', obrigatorio: true, rotulo: 'Mercadoria' },
  dia_embarque: { coluna: 'dia_embarque', tipo: 'data', obrigatorio: true, rotulo: 'Dia do embarque' },
  tolerancia_carregamento: { coluna: 'tolerancia_carregamento', tipo: 'data', rotulo: 'Tolerância' },
  data_limite_entrega: { coluna: 'data_limite_entrega', tipo: 'data', obrigatorio: true, rotulo: 'Data limite de entrega' },
  tipo_carga: { coluna: 'tipo_carga', tipo: 'opcao', opcoes: ['Paletizada', 'Sacaria', 'Big Bag'], obrigatorio: true, rotulo: 'Tipo de carga' },
  tipo_carroceria: { coluna: 'tipo_carroceria', tipo: 'opcao', opcoes: ['Sider', 'Graneleiro', 'Grade Baixa', 'Baú'], obrigatorio: true, rotulo: 'Tipo de carroceria' },
  // Frete empresa: "por tonelada" (frete bruto = peso em kg ÷ 1000 × R$ por tonelada) ou "fechada"
  // (frete bruto digitado). Peso e R$/t só são obrigatórios no "por tonelada" (ver aplicarRegrasFrete).
  frete_empresa_tipo: { coluna: 'frete_tipo', tipo: 'opcao', opcoes: ['por tonelada', 'fechada'], obrigatorio: true, rotulo: 'Frete empresa' },
  peso_kg: { coluna: 'peso', tipo: 'numero', rotulo: 'Peso da carga (kg)' },
  valor_tonelada: { coluna: 'valor_tonelada', tipo: 'numero', rotulo: 'R$ por tonelada' },
  frete_bruto: { coluna: 'frete_bruto', tipo: 'numero', rotulo: 'Frete bruto' },
  frete_motorista: { coluna: 'frete_motorista', tipo: 'numero', obrigatorio: true, rotulo: 'Frete motorista' },
  pedagio_tipo: { coluna: 'pedagio_tipo', tipo: 'opcao', opcoes: ['incluso', '+ pedágio'], obrigatorio: true, rotulo: 'Pedágio' },
  valor_pedagio: { coluna: 'valor_pedagio', tipo: 'numero', rotulo: 'Valor do pedágio' },
  rota: { coluna: 'rota', tipo: 'texto', max: 500, rotulo: 'Rota' },
  icms_tipo: { coluna: 'icms_tipo', tipo: 'opcao', opcoes: ['incluso', '+ ICMS'], obrigatorio: true, rotulo: 'ICMS' },
  aliquota_icms: { coluna: 'aliquota', tipo: 'numero', max: 100, obrigatorio: true, rotulo: 'Alíquota' },
  taxa_descarga: { coluna: 'taxa_descarga', tipo: 'texto', max: 100, rotulo: 'Taxa de descarga' },
  valor_descarga: { coluna: 'valor_descarga', tipo: 'numero', obrigatorio: true, rotulo: 'Valor da descarga' },
}
const NUMERICOS = Object.keys(CAMPOS).filter((campo) => CAMPOS[campo].tipo === 'numero')

const SQL_CARGAS = `
  SELECT c.id, lower(m.codigo) AS modulo_atual, c.status, c.criada_em, c.atualizada_em,
         cc.cliente_id::text, cc.local_embarque_id::text, cc.destinatario_id::text,
         cc.mercadoria_id::text, me.nome AS mercadoria_nome,
         cc.dia_embarque, cc.tolerancia_carregamento, cc.data_limite_entrega,
         cc.tipo_carga, cc.tipo_carroceria, cc.peso AS peso_kg,
         cc.frete_tipo AS frete_empresa_tipo, cc.valor_tonelada, cc.frete_bruto, cc.frete_motorista, cc.pedagio_tipo, cc.valor_pedagio, cc.rota,
         cc.icms_tipo, cc.aliquota AS aliquota_icms, cc.taxa_descarga, cc.valor_descarga,
         cc.padrao_embarque_snapshot AS padrao_embarque
    FROM cargas c
    JOIN carga_comercial cc ON cc.carga_id = c.id
    JOIN modulos m ON m.id = c.modulo_atual_id
    LEFT JOIN mercadorias me ON me.id = cc.mercadoria_id`

// Formato que o front usa: ids em texto, números como number e vazios como ''.
function montarCarga(row) {
  const carga = { ...row, id: String(row.id) }
  for (const campo of NUMERICOS) carga[campo] = row[campo] == null ? '' : Number(row[campo])
  for (const campo of ['tolerancia_carregamento', 'rota', 'taxa_descarga', 'padrao_embarque', 'mercadoria_id', 'mercadoria_nome']) {
    carga[campo] = row[campo] ?? ''
  }
  return carga
}

async function buscarCarga(id, client = db, { travar = false } = {}) {
  const { rows } = await client.query(
    `${SQL_CARGAS} WHERE c.id = $1 AND c.status = 'ativa'${travar ? ' FOR UPDATE OF c' : ''}`,
    [id],
  )
  return rows[0] ? montarCarga(rows[0]) : null
}

const modulosDoUsuario = (req) => req.modulos.map((modulo) => modulo.codigo.toLowerCase())
const temModulo = (req, modulo) => modulosDoUsuario(req).includes(modulo)

function lerIdCarga(valor) {
  const id = idValido(valor)
  exigir(id, 'Carga não encontrada.', 404)
  return id
}

function dataValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const data = new Date(`${valor}T00:00:00Z`)
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(valor)
}

// Converte um campo vindo do front para o valor do banco. Vazio vira null.
function lerCampo(campo, valor) {
  const regra = CAMPOS[campo]
  const vazio = valor === null || valor === undefined || String(valor).trim() === ''
  if (vazio) {
    exigir(!regra.obrigatorio, `Preencha o campo "${regra.rotulo}".`)
    return null
  }
  switch (regra.tipo) {
    case 'id': {
      const id = idValido(valor)
      exigir(id, `Selecione um valor válido em "${regra.rotulo}".`)
      return id
    }
    case 'data':
      exigir(dataValida(String(valor)), `Data inválida em "${regra.rotulo}".`)
      return String(valor)
    case 'opcao':
      exigir(regra.opcoes.includes(valor), `Opção inválida em "${regra.rotulo}".`)
      return valor
    case 'numero': {
      const numero = Number(valor)
      exigir(Number.isFinite(numero) && numero >= 0, `Valor inválido em "${regra.rotulo}".`)
      exigir(regra.max === undefined || numero <= regra.max, `"${regra.rotulo}" deve ser no máximo ${regra.max}.`)
      exigir(numero < 1e12, `Valor muito alto em "${regra.rotulo}".`)
      return numero
    }
    default:
      return texto(String(valor), regra.max) || null
  }
}

// Frete empresa "por tonelada": exige peso (kg) e R$ por tonelada e calcula o frete bruto.
// "fechada": o frete bruto é digitado e o R$ por tonelada não se aplica.
function aplicarRegrasFrete(dados) {
  if (dados.frete_empresa_tipo === 'por tonelada') {
    exigir(dados.peso_kg, 'Preencha o campo "Peso da carga (kg)": o frete é por tonelada.')
    exigir(dados.valor_tonelada, 'Preencha o campo "R$ por tonelada".')
    dados.frete_bruto = Math.round((dados.peso_kg / 1000) * dados.valor_tonelada * 100) / 100
  } else {
    dados.valor_tonelada = null
    exigir(dados.frete_bruto !== null && dados.frete_bruto !== undefined, 'Preencha o campo "Frete bruto".')
  }
  return dados
}

// Confere as ligações com os cadastros e devolve o padrão de embarque do local.
// mercadoriaAtual: a carga pode manter uma mercadoria que foi inativada depois.
async function conferirRelacoes(client, dados, mercadoriaAtual = null) {
  const { rows: mercadorias } = await client.query(
    'SELECT 1 FROM mercadorias WHERE id = $1 AND (ativo OR id = $2::bigint)',
    [dados.mercadoria_id, mercadoriaAtual],
  )
  exigir(mercadorias.length, 'Selecione uma mercadoria válida.')

  const { rows: clientes } = await client.query(
    'SELECT id::text, remetente, destinatario FROM clientes WHERE id = ANY($1::bigint[]) AND ativo',
    [[dados.cliente_id, dados.destinatario_id]],
  )
  const cliente = clientes.find((item) => item.id === dados.cliente_id)
  const destinatario = clientes.find((item) => item.id === dados.destinatario_id)
  exigir(cliente?.remetente, 'Selecione um cliente remetente válido.')
  exigir(destinatario?.destinatario, 'Selecione um destinatário válido.')

  const { rows: locais } = await client.query(
    `SELECT p.descricao FROM locais_embarque l
       LEFT JOIN padroes_embarque p ON p.local_embarque_id = l.id
      WHERE l.id = $1 AND l.cliente_id = $2 AND l.ativo`,
    [dados.local_embarque_id, dados.cliente_id],
  )
  exigir(locais.length, 'O local de embarque deve pertencer ao cliente selecionado.')
  return locais[0].descricao ?? null
}

async function idDoModulo(client, modulo) {
  const { rows } = await client.query('SELECT id FROM modulos WHERE codigo = $1', [modulo.toUpperCase()])
  exigir(rows[0], 'Módulo inválido.')
  return rows[0].id
}

function auditar(client, req, evento, cargaId, antes, depois, motivo = null) {
  return registrarAcao(client, {
    admin: req.usuario,
    evento,
    entidade: 'carga',
    entidadeId: cargaId,
    ip: req.ip,
    antes,
    depois,
    motivo,
  })
}

// ---------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------
router.get('/', tratar(async (req, res) => {
  const { rows } = await db.query(`${SQL_CARGAS} WHERE c.status = 'ativa' ORDER BY c.criada_em DESC`)
  res.json(rows.map(montarCarga))
}))

// Registro das canceladas (a carga em si foi excluída, RF14). Alimenta o dashboard.
router.get('/cancelamentos', tratar(async (req, res) => {
  const { rows } = await db.query(
    `SELECT carga_id::text AS id, cliente_id::text, frete_bruto, motivo, cancelado_em
       FROM cargas_canceladas
      WHERE cancelado_em >= now() - interval '13 months'
      ORDER BY cancelado_em DESC`,
  )
  res.json(rows.map((row) => ({
    ...row,
    frete_bruto: row.frete_bruto == null ? 0 : Number(row.frete_bruto),
    motivo: row.motivo ?? '',
  })))
}))

router.get('/:id', tratar(async (req, res) => {
  const carga = await buscarCarga(lerIdCarga(req.params.id))
  exigir(carga, 'Carga não encontrada.', 404)
  res.json(carga)
}))

// ---------------------------------------------------------------------
// Criação (RF03): só quem tem o módulo Comercial.
// ---------------------------------------------------------------------
router.post('/', tratar(async (req, res) => {
  exigir(temModulo(req, 'comercial'), 'Somente usuários do Comercial podem criar cargas.', 403)
  const corpo = req.body ?? {}
  const dados = aplicarRegrasFrete(
    Object.fromEntries(Object.keys(CAMPOS).map((campo) => [campo, lerCampo(campo, corpo[campo])])),
  )

  const carga = await db.transacao(async (client) => {
    const padrao = await conferirRelacoes(client, dados)
    const moduloId = await idDoModulo(client, 'comercial')
    const { rows } = await client.query(
      'INSERT INTO cargas (criado_por, modulo_atual_id) VALUES ($1, $2) RETURNING id',
      [req.usuario.id, moduloId],
    )
    const id = rows[0].id
    const campos = Object.keys(CAMPOS)
    await client.query(
      `INSERT INTO carga_comercial (carga_id, ${campos.map((campo) => CAMPOS[campo].coluna).join(', ')}, padrao_embarque_snapshot)
       VALUES ($1, ${campos.map((_, i) => `$${i + 2}`).join(', ')}, $${campos.length + 2})`,
      [id, ...campos.map((campo) => dados[campo]), padrao],
    )
    const criada = await buscarCarga(id, client)
    await auditar(client, req, 'carga_criada', id, null, criada)
    return criada
  })
  res.status(201).json(carga)
}))

// ---------------------------------------------------------------------
// Alteração (RF02, RN03): a carga precisa estar no módulo do usuário, e ele só
// altera os campos desse módulo. Hoje todos os campos são do Comercial.
// ---------------------------------------------------------------------
router.patch('/:id', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  const corpo = req.body ?? {}
  const enviados = Object.keys(corpo).filter((campo) => campo !== 'padrao_embarque')
  exigir(enviados.length, 'Nenhuma alteração enviada.')
  const desconhecido = enviados.find((campo) => !CAMPOS[campo])
  exigir(!desconhecido, `O campo "${desconhecido}" não pertence aos módulos do seu usuário.`, 403)

  const resultado = await db.transacao(async (client) => {
    const antes = await buscarCarga(id, client, { travar: true })
    exigir(antes, 'Carga não encontrada.', 404)
    exigir(antes.modulo_atual === 'comercial', 'Esta carga não está no Comercial: os campos do Comercial não podem ser alterados agora.', 403)
    exigir(temModulo(req, 'comercial'), 'Você não tem permissão para alterar os campos do Comercial.', 403)

    const atuais = Object.fromEntries(Object.keys(CAMPOS).map((campo) => [campo, antes[campo] === '' ? null : antes[campo]]))
    const novos = { ...atuais }
    for (const campo of enviados) novos[campo] = lerCampo(campo, corpo[campo])
    // Obrigatórios valem para a carga inteira (ex.: carga antiga sem mercadoria pede o campo ao editar).
    for (const [campo, regra] of Object.entries(CAMPOS)) {
      exigir(!regra.obrigatorio || (novos[campo] !== null && novos[campo] !== ''), `Preencha o campo "${regra.rotulo}".`)
    }
    aplicarRegrasFrete(novos)

    const mudou = (campo) => String(novos[campo] ?? '') !== String(atuais[campo] ?? '')
    const alterados = Object.keys(CAMPOS).filter(mudou)
    if (!alterados.length) return antes

    const padrao = await conferirRelacoes(client, novos, atuais.mercadoria_id)
    const trocouLocal = mudou('local_embarque_id') || mudou('cliente_id')
    const sets = alterados.map((campo, i) => `${CAMPOS[campo].coluna} = $${i + 2}`)
    const valores = alterados.map((campo) => novos[campo])
    if (trocouLocal) {
      sets.push(`padrao_embarque_snapshot = $${valores.length + 2}`)
      valores.push(padrao)
    }
    await client.query(`UPDATE carga_comercial SET ${sets.join(', ')} WHERE carga_id = $1`, [id, ...valores])
    await client.query('UPDATE cargas SET atualizada_em = now() WHERE id = $1', [id])

    // RF19: campo, valor anterior e valor novo.
    await auditar(
      client, req, 'carga_alterada', id,
      Object.fromEntries(alterados.map((campo) => [campo, atuais[campo]])),
      Object.fromEntries(alterados.map((campo) => [campo, novos[campo]])),
    )
    return buscarCarga(id, client)
  })
  res.json(resultado)
}))

// ---------------------------------------------------------------------
// Movimento entre módulos (RF04, RF12, RN02): só sai do módulo do usuário,
// avança uma etapa ou volta da Contratação para o Comercial.
// ---------------------------------------------------------------------
router.post('/:id/mover', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  const destino = String(req.body?.modulo ?? '').toLowerCase()

  const resultado = await db.transacao(async (client) => {
    const carga = await buscarCarga(id, client, { travar: true })
    exigir(carga, 'Carga não encontrada.', 404)
    const origem = carga.modulo_atual
    const indiceOrigem = FLUXO.indexOf(origem)
    const indiceDestino = FLUXO.indexOf(destino)
    exigir(indiceOrigem !== -1 && indiceDestino !== -1, 'Módulo inválido.')
    exigir(origem !== destino, 'A carga já está neste módulo.')
    exigir(temModulo(req, origem), 'Esta carga está em um módulo que você não acessa.', 403)
    const avanco = indiceDestino === indiceOrigem + 1
    const devolucao = origem === 'contratacao' && destino === 'comercial'
    exigir(avanco || devolucao, 'Movimento não permitido para esta carga.', 403)

    const moduloId = await idDoModulo(client, destino)
    await client.query('UPDATE cargas SET modulo_atual_id = $1, atualizada_em = now() WHERE id = $2', [moduloId, id])
    await auditar(client, req, devolucao ? 'carga_devolvida' : 'carga_movida', id, { modulo: origem }, { modulo: destino })
    return buscarCarga(id, client)
  })
  res.json(resultado)
}))

// ---------------------------------------------------------------------
// Cancelamento (RF14): só o Comercial, em qualquer módulo. A carga é excluída
// e fica só o registro em cargas_canceladas (dashboard) e na auditoria.
// ---------------------------------------------------------------------
router.post('/:id/cancelar', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  exigir(temModulo(req, 'comercial'), 'Somente o Comercial pode cancelar cargas.', 403)
  const motivo = texto(req.body?.motivo, 500) || null

  await db.transacao(async (client) => {
    const carga = await buscarCarga(id, client, { travar: true })
    exigir(carga, 'Carga não encontrada.', 404)
    await client.query(
      `INSERT INTO cargas_canceladas (carga_id, cliente_id, frete_bruto, motivo, cancelado_por)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, carga.cliente_id, carga.frete_bruto === '' ? null : carga.frete_bruto, motivo, req.usuario.id],
    )
    await client.query('DELETE FROM carga_comercial WHERE carga_id = $1', [id])
    await client.query('DELETE FROM cargas WHERE id = $1', [id])
    await auditar(client, req, 'carga_cancelada', id, carga, null, motivo)
  })
  res.json({ id })
}))

module.exports = router
