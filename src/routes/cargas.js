const express = require('express')
const db = require('../db')
const { exigirLogin } = require('../auth/sessao')
const { registrarAcao } = require('../auth/auditoria')
const { exigir, texto, idValido } = require('../cadastros/validacao')
const { tratar } = require('./tratarErros')

// Cargas: campos do Comercial (RF03), da Contratação e do Gerenciamento de Risco (GR).
// Toda regra de permissão é repetida aqui, independente do que o front mostra (RF02, RN02, RN08).
const router = express.Router()
router.use(exigirLogin)

// Módulos que aparecem no quadro, em ordem (igual a web/src/config/modulos.js).
const FLUXO = ['comercial', 'contratacao', 'gr']

// Carrocerias do cadastro de veículos (sem Truck/Toco, que são tipos de veículo).
// Igual a web/src/config/veiculos.js e aos CHECKs do db/014.
const CARROCERIAS = ['Sider', 'Graneleiro', 'Grade Baixa', 'Baú', 'Baú Frigorífico', 'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque']
const TIPOS_VEICULO = ['Toco', 'Truck', 'Carreta', 'Bitrem', 'Tritrem', 'Rodotrem']
const FORMAS_PAGAMENTO = ['REPOM', 'PIX', 'Outro']
// Igual a web/src/config/camposCarga.js e ao CHECK do db/016.
const STATUS_GR = ['Aguardando documento', 'Aprovado', 'Reprovado', 'Liberado']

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
  // Várias carrocerias aceitas para a carga.
  tipo_carroceria: { coluna: 'tipo_carroceria', tipo: 'lista', opcoes: CARROCERIAS, obrigatorio: true, rotulo: 'Tipo de carroceria' },
  // Frete empresa: "por tonelada" (frete bruto = peso em kg ÷ 1000 × R$ por tonelada) ou "fechada"
  // (frete bruto digitado). Peso e R$/t só são obrigatórios no "por tonelada" (ver aplicarRegrasFrete).
  frete_empresa_tipo: { coluna: 'frete_tipo', tipo: 'opcao', opcoes: ['por tonelada', 'fechada'], obrigatorio: true, rotulo: 'Frete empresa' },
  // Peso único: o peso do Comercial vale até o fim. Pesos diferentes: a Contratação informa o peso final.
  peso_tipo: { coluna: 'peso_tipo', tipo: 'opcao', opcoes: ['peso único', 'pesos diferentes'], obrigatorio: true, rotulo: 'Definição do peso' },
  peso_kg: { coluna: 'peso', tipo: 'numero', rotulo: 'Peso da carga (kg)' },
  valor_tonelada: { coluna: 'valor_tonelada', tipo: 'numero', rotulo: 'R$ por tonelada' },
  frete_bruto: { coluna: 'frete_bruto', tipo: 'numero', rotulo: 'Frete bruto' },
  frete_motorista: { coluna: 'frete_motorista', tipo: 'numero', obrigatorio: true, rotulo: 'Frete motorista' },
  pedagio_tipo: { coluna: 'pedagio_tipo', tipo: 'opcao', opcoes: ['incluso', '+ pedágio', 'sem pedágio'], obrigatorio: true, rotulo: 'Pedágio' },
  valor_pedagio: { coluna: 'valor_pedagio', tipo: 'numero', rotulo: 'Valor do pedágio' },
  rota: { coluna: 'rota', tipo: 'texto', max: 500, rotulo: 'Rota' },
  icms_tipo: { coluna: 'icms_tipo', tipo: 'opcao', opcoes: ['incluso', '+ ICMS'], obrigatorio: true, rotulo: 'ICMS' },
  aliquota_icms: { coluna: 'aliquota', tipo: 'numero', max: 100, obrigatorio: true, rotulo: 'Alíquota' },
  taxa_descarga: { coluna: 'taxa_descarga', tipo: 'texto', max: 100, rotulo: 'Taxa de descarga' },
  valor_descarga: { coluna: 'valor_descarga', tipo: 'numero', obrigatorio: true, rotulo: 'Valor da descarga' },
}

// Campos da Contratação (tabela carga_contratacao). Todos obrigatórios, menos o peso final
// (só com "pesos diferentes") e o texto de "Outro" no pagamento (ver aplicarRegrasContratacao).
// Igual a web/src/config/camposCarga.js.
const CAMPOS_CONTRATACAO = {
  contratado: { coluna: 'contratado', tipo: 'booleano', obrigatorio: true, rotulo: 'Contratado?' },
  valor_motorista: { coluna: 'valor_motorista', tipo: 'numero', rotulo: 'Valor fechado com o motorista' },
  motorista_id: { coluna: 'motorista_id', tipo: 'id', rotulo: 'Motorista' },
  peso_final: { coluna: 'peso', tipo: 'numero', rotulo: 'Peso final (kg)' },
  tipo_veiculo: { coluna: 'tipo_veiculo', tipo: 'opcao', opcoes: TIPOS_VEICULO, rotulo: 'Tipo de veículo contratado' },
  carroceria_veiculo: { coluna: 'tipo_carroceria', tipo: 'opcao', opcoes: CARROCERIAS, rotulo: 'Tipo da carroceria do veículo' },
  forma_pagamento: { coluna: 'forma_pagamento', tipo: 'opcao', opcoes: FORMAS_PAGAMENTO, rotulo: 'Forma de pagamento' },
  forma_pagamento_outro: { coluna: 'forma_pagamento_outro', tipo: 'texto', max: 100, rotulo: 'Outra forma de pagamento' },
  // Percentual do valor fechado com o motorista (o valor em R$ é calculado na tela).
  percentual_adiantamento: { coluna: 'percentual_adiantamento', tipo: 'numero', max: 100, rotulo: 'Percentual de adiantamento' },
  modelo_tag: { coluna: 'modelo_tag', tipo: 'texto', max: 100, rotulo: 'Modelo TAG' },
}
// Campos do GR (tabela carga_gr). A data e hora de cada cadastro só existe quando ele é "Sim".
const CAMPOS_GR = {
  cadastro_atua: { coluna: 'cadastro_atua', tipo: 'booleano', obrigatorio: true, rotulo: 'Cadastro ATUA' },
  cadastro_atua_em: { coluna: 'cadastro_atua_em', tipo: 'datahora', rotulo: 'Data e hora do cadastro ATUA' },
  cadastro_apprtc: { coluna: 'cadastro_apprtc', tipo: 'booleano', obrigatorio: true, rotulo: 'Cadastro AppRTC' },
  cadastro_apprtc_em: { coluna: 'cadastro_apprtc_em', tipo: 'datahora', rotulo: 'Data e hora do cadastro AppRTC' },
  status_gr: { coluna: 'status_gr', tipo: 'opcao', opcoes: STATUS_GR, obrigatorio: true, rotulo: 'Status da carga' },
}
const NUMERICOS = [...Object.entries(CAMPOS), ...Object.entries(CAMPOS_CONTRATACAO)]
  .filter(([, regra]) => regra.tipo === 'numero')
  .map(([campo]) => campo)
// Campos de texto da Contratação que voltam como '' quando vazios.
const TEXTOS_CONTRATACAO = [
  'motorista_id', 'motorista_nome', 'veiculo_id', 'placa_veiculo', 'tipo_veiculo', 'carroceria_veiculo',
  'forma_pagamento', 'forma_pagamento_outro', 'modelo_tag',
]

const SQL_CARGAS = `
  SELECT c.id, lower(m.codigo) AS modulo_atual, c.status, c.criada_em, c.atualizada_em,
         cc.cliente_id::text, cc.local_embarque_id::text, cc.destinatario_id::text,
         cc.mercadoria_id::text, me.nome AS mercadoria_nome,
         cc.dia_embarque, cc.tolerancia_carregamento, cc.data_limite_entrega,
         cc.tipo_carga, cc.tipo_carroceria, cc.peso_tipo, cc.peso AS peso_kg,
         cc.frete_tipo AS frete_empresa_tipo, cc.valor_tonelada, cc.frete_bruto, cc.frete_motorista, cc.pedagio_tipo, cc.valor_pedagio, cc.rota,
         cc.icms_tipo, cc.aliquota AS aliquota_icms, cc.taxa_descarga, cc.valor_descarga,
         cc.padrao_embarque_snapshot AS padrao_embarque,
         ct.contratado, ct.valor_motorista, ct.motorista_id::text, mo.nome AS motorista_nome,
         COALESCE(ve.id, vm.id)::text AS veiculo_id, COALESCE(ve.placa_cavalo, vm.placa_cavalo) AS placa_veiculo,
         ct.peso AS peso_final, ct.tipo_veiculo, ct.tipo_carroceria AS carroceria_veiculo, ct.forma_pagamento,
         ct.forma_pagamento_outro, ct.percentual_adiantamento, ct.modelo_tag,
         gr.cadastro_atua, gr.cadastro_atua_em, gr.cadastro_apprtc, gr.cadastro_apprtc_em, gr.status_gr
    FROM cargas c
    JOIN carga_comercial cc ON cc.carga_id = c.id
    JOIN modulos m ON m.id = c.modulo_atual_id
    LEFT JOIN mercadorias me ON me.id = cc.mercadoria_id
    LEFT JOIN carga_contratacao ct ON ct.carga_id = c.id
    LEFT JOIN carga_gr gr ON gr.carga_id = c.id
    LEFT JOIN motoristas mo ON mo.id = ct.motorista_id
    LEFT JOIN veiculos ve ON ve.id = ct.veiculo_id
    -- Contratado sem placas e o motorista ganhou um caminhão depois: mostra o caminhão atual.
    LEFT JOIN veiculos vm ON ct.veiculo_id IS NULL AND vm.motorista_id = ct.motorista_id AND vm.ativo`

// Formato que o front usa: ids em texto, números como number e vazios como ''.
function montarCarga(row) {
  const carga = { ...row, id: String(row.id) }
  for (const campo of NUMERICOS) carga[campo] = row[campo] == null ? '' : Number(row[campo])
  for (const campo of ['tolerancia_carregamento', 'rota', 'taxa_descarga', 'padrao_embarque', 'mercadoria_id', 'mercadoria_nome', 'peso_tipo', ...TEXTOS_CONTRATACAO]) {
    carga[campo] = row[campo] ?? ''
  }
  // Lista de carrocerias aceitas (as cargas antigas tinham só uma).
  carga.tipo_carroceria = row.tipo_carroceria ?? []
  // null = a Contratação ainda não preencheu nada.
  carga.contratado = row.contratado ?? null
  // GR: null / '' = ainda não preenchido. Data e hora em ISO (o front mostra no fuso local).
  for (const campo of ['cadastro_atua', 'cadastro_apprtc']) {
    carga[campo] = row[campo] ?? null
    carga[`${campo}_em`] = row[`${campo}_em`]?.toISOString() ?? ''
  }
  carga.status_gr = row.status_gr ?? ''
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
function lerCampo(campo, valor, mapa = CAMPOS) {
  const regra = mapa[campo]
  const vazio = valor === null || valor === undefined || String(valor).trim() === '' || (Array.isArray(valor) && !valor.length)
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
    case 'datahora': {
      // Exige o fuso na data enviada: sem ele o servidor poderia gravar outro horário.
      const data = new Date(String(valor))
      exigir(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(String(valor))
        && dataValida(String(valor).slice(0, 10)) && !Number.isNaN(data.getTime()), `Data e hora inválidas em "${regra.rotulo}".`)
      return data.toISOString()
    }
    case 'opcao':
      exigir(regra.opcoes.includes(valor), `Opção inválida em "${regra.rotulo}".`)
      return valor
    case 'lista':
      // Sem repetição e na ordem das opções, para comparar alterações sem falso positivo.
      exigir(Array.isArray(valor) && valor.every((item) => regra.opcoes.includes(item)), `Opção inválida em "${regra.rotulo}".`)
      return regra.opcoes.filter((opcao) => valor.includes(opcao))
    case 'booleano':
      exigir(typeof valor === 'boolean', `Escolha "Sim" ou "Não" em "${regra.rotulo}".`)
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

const vazioParaNull = (valor) => (valor === '' || (Array.isArray(valor) && !valor.length) ? null : valor)

// Frete empresa "por tonelada": exige peso (kg) e R$ por tonelada e calcula o frete bruto.
// "fechada": o frete bruto é digitado e o R$ por tonelada não se aplica.
function aplicarRegrasFrete(dados) {
  // "Sem pedágio": não há valor de pedágio.
  if (dados.pedagio_tipo === 'sem pedágio') dados.valor_pedagio = null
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

// ---------------------------------------------------------------------
// Histórico da carga: os eventos da auditoria (RF19) em linguagem de quem usa o quadro.
// Ids viram nomes aqui; datas, valores e pesos são formatados na tela pelo "tipo".
// ---------------------------------------------------------------------
const EVENTOS_HISTORICO = ['carga_criada', 'carga_alterada', 'carga_contratacao_alterada', 'carga_gr_alterada', 'carga_movida', 'carga_devolvida']
const MODULO_DO_EVENTO = { carga_alterada: 'comercial', carga_contratacao_alterada: 'contratacao', carga_gr_alterada: 'gr' }
const TIPO_NA_TELA = {
  valor_tonelada: 'moeda', frete_bruto: 'moeda', frete_motorista: 'moeda', valor_pedagio: 'moeda', valor_descarga: 'moeda', valor_motorista: 'moeda',
  peso_kg: 'peso', peso_final: 'peso',
  aliquota_icms: 'percentual', percentual_adiantamento: 'percentual',
}
// Campos que guardam um id: a consulta que devolve o nome de cada um.
const NOMES_POR_ID = {
  cliente_id: 'SELECT id::text, nome FROM clientes WHERE id = ANY($1::bigint[])',
  destinatario_id: 'SELECT id::text, nome FROM clientes WHERE id = ANY($1::bigint[])',
  local_embarque_id: 'SELECT id::text, nome_local AS nome FROM locais_embarque WHERE id = ANY($1::bigint[])',
  mercadoria_id: 'SELECT id::text, nome FROM mercadorias WHERE id = ANY($1::bigint[])',
  motorista_id: 'SELECT id::text, nome FROM motoristas WHERE id = ANY($1::bigint[])',
  veiculo_id: 'SELECT id::text, placa_cavalo AS nome FROM veiculos WHERE id = ANY($1::bigint[])',
}
const REGRA_DO_CAMPO = { ...CAMPOS, ...CAMPOS_CONTRATACAO, ...CAMPOS_GR, veiculo_id: { tipo: 'id', rotulo: 'Caminhão (placa)' } }
const ORDEM_DOS_CAMPOS = Object.keys(REGRA_DO_CAMPO)

function tipoNaTela(campo) {
  const tipo = REGRA_DO_CAMPO[campo]?.tipo
  if (TIPO_NA_TELA[campo]) return TIPO_NA_TELA[campo]
  return { data: 'data', datahora: 'datahora', booleano: 'booleano', lista: 'lista' }[tipo] ?? 'texto'
}

async function nomesDosIds(eventos) {
  const pedidos = {}
  for (const evento of eventos) {
    for (const lado of ['antes', 'depois']) {
      for (const [campo, valor] of Object.entries(evento.detalhes?.[lado] ?? {})) {
        if (NOMES_POR_ID[campo] && valor) (pedidos[campo] ??= new Set()).add(String(valor))
      }
    }
  }
  const nomes = {}
  await Promise.all(Object.entries(pedidos).map(async ([campo, ids]) => {
    const { rows } = await db.query(NOMES_POR_ID[campo], [[...ids].filter((id) => /^\d+$/.test(id))])
    nomes[campo] = Object.fromEntries(rows.map((row) => [row.id, row.nome]))
  }))
  return nomes
}

function montarEvento(row, nomes, usuarioId) {
  const { antes, depois, motivo } = row.detalhes ?? {}
  const item = {
    id: String(row.id),
    evento: row.evento,
    quando: row.criado_em,
    autor: row.autor_nome || row.email || 'Usuário removido',
    meu: String(row.usuario_id) === String(usuarioId),
    motivo: motivo || '',
  }
  if (row.evento === 'carga_movida' || row.evento === 'carga_devolvida') {
    return { ...item, de: antes?.modulo ?? '', para: depois?.modulo ?? '' }
  }
  if (row.evento === 'carga_criada') return { ...item, modulo: 'comercial' }
  const valor = (campo, bruto) => (NOMES_POR_ID[campo] && bruto ? nomes[campo]?.[String(bruto)] ?? 'Cadastro removido' : bruto)
  // Na mesma ordem dos campos na tela.
  const mudancas = ORDEM_DOS_CAMPOS
    .filter((campo) => (antes && campo in antes) || (depois && campo in depois))
    .map((campo) => ({
      campo,
      rotulo: REGRA_DO_CAMPO[campo].rotulo,
      tipo: tipoNaTela(campo),
      antes: valor(campo, antes?.[campo]) ?? null,
      depois: valor(campo, depois?.[campo]) ?? null,
    }))
  return { ...item, modulo: MODULO_DO_EVENTO[row.evento], mudancas }
}

router.get('/:id/historico', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  exigir(await buscarCarga(id), 'Carga não encontrada.', 404)
  const [{ rows }, visto] = await Promise.all([
    db.query(
      `SELECT a.id, a.evento, a.criado_em, a.usuario_id, a.email, a.detalhes, u.nome AS autor_nome
         FROM auditoria a
         LEFT JOIN usuarios u ON u.id = a.usuario_id
        WHERE a.entidade = 'carga' AND a.entidade_id = $1 AND a.evento = ANY($2)
        ORDER BY a.criado_em DESC, a.id DESC
        LIMIT 200`,
      [String(id), EVENTOS_HISTORICO],
    ),
    db.query('SELECT visto_em FROM carga_historico_visto WHERE usuario_id = $1 AND carga_id = $2', [req.usuario.id, id]),
  ])
  const vistoEm = visto.rows[0]?.visto_em ?? null
  const nomes = await nomesDosIds(rows)
  const itens = rows.map((row) => ({
    ...montarEvento(row, nomes, req.usuario.id),
    // Novidade: feita por outra pessoa depois da última vez que o usuário abriu o histórico.
    novo: String(row.usuario_id) !== String(req.usuario.id) && (!vistoEm || row.criado_em > vistoEm),
  }))
  res.json({ itens, nao_vistos: itens.filter((item) => item.novo).length })
}))

// Abriu o histórico: tudo o que existe até agora passa a ser "visto" para este usuário.
router.post('/:id/historico/visto', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  exigir(await buscarCarga(id), 'Carga não encontrada.', 404)
  await db.query(
    `INSERT INTO carga_historico_visto (usuario_id, carga_id, visto_em) VALUES ($1, $2, now())
     ON CONFLICT (usuario_id, carga_id) DO UPDATE SET visto_em = now()`,
    [req.usuario.id, id],
  )
  res.json({ ok: true })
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

    const atuais = Object.fromEntries(Object.keys(CAMPOS).map((campo) => [campo, vazioParaNull(antes[campo])]))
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
// Contratação: a carga precisa estar na Contratação e o usuário ter o módulo.
// O corpo traz todos os campos da área (a tela sempre manda o formulário inteiro).
// ---------------------------------------------------------------------

// Todos os campos são obrigatórios. Exceções: o peso final só existe quando o Comercial
// marcou "pesos diferentes", e o texto de "Outro" só quando a forma de pagamento é "Outro".
function aplicarRegrasContratacao(dados, carga) {
  const pesosDiferentes = carga.peso_tipo === 'pesos diferentes'
  if (!pesosDiferentes) dados.peso_final = null
  if (dados.forma_pagamento !== 'Outro') dados.forma_pagamento_outro = null
  for (const [campo, regra] of Object.entries(CAMPOS_CONTRATACAO)) {
    if (campo === 'forma_pagamento_outro' || (campo === 'peso_final' && !pesosDiferentes)) continue
    exigir(dados[campo] !== null, `Preencha o campo "${regra.rotulo}".`)
  }
  exigir(dados.forma_pagamento !== 'Outro' || dados.forma_pagamento_outro, 'Informe qual é a outra forma de pagamento.')
  return dados
}

// O que cada módulo exige para a carga avançar ao próximo.
// Contratação: área preenchida, caminhão contratado e motorista com caminhão vinculado
// (pode-se salvar a Contratação com um motorista sem placas, mas não avançar com ele).
function conferirSaida(carga) {
  if (carga.modulo_atual !== 'contratacao') return
  exigir(carga.contratado !== null, 'Preencha e salve a área da Contratação antes de avançar a carga.')
  exigir(carga.contratado === true, 'A carga só avança depois de contratada (Contratado? = Sim).')
  exigir(carga.veiculo_id, `O motorista ${carga.motorista_nome} não tem caminhão vinculado: vincule um caminhão a ele no cadastro antes de avançar a carga.`)
}

// Motorista ativo (ou o que já estava na carga, mesmo que inativado depois) e o caminhão
// dele no momento da contratação. Sem caminhão vinculado = contratado sem placas.
async function conferirMotorista(client, motoristaId, motoristaAtual) {
  if (!motoristaId) return null
  const { rows } = await client.query(
    `SELECT v.id::text AS veiculo_id
       FROM motoristas m
       LEFT JOIN veiculos v ON v.motorista_id = m.id AND v.ativo
      WHERE m.id = $1 AND (m.ativo OR m.id = $2::bigint)`,
    [motoristaId, motoristaAtual || null],
  )
  exigir(rows.length, 'Selecione um motorista válido.')
  return rows[0].veiculo_id
}

router.put('/:id/contratacao', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  const corpo = req.body ?? {}
  const desconhecido = Object.keys(corpo).find((campo) => !CAMPOS_CONTRATACAO[campo])
  exigir(!desconhecido, `O campo "${desconhecido}" não pertence à Contratação.`, 403)

  const resultado = await db.transacao(async (client) => {
    const antes = await buscarCarga(id, client, { travar: true })
    exigir(antes, 'Carga não encontrada.', 404)
    exigir(antes.modulo_atual === 'contratacao', 'Esta carga não está na Contratação: os campos da Contratação não podem ser alterados agora.', 403)
    exigir(temModulo(req, 'contratacao'), 'Você não tem permissão para alterar os campos da Contratação.', 403)

    const dados = aplicarRegrasContratacao(
      Object.fromEntries(Object.keys(CAMPOS_CONTRATACAO).map((campo) => [campo, lerCampo(campo, corpo[campo], CAMPOS_CONTRATACAO)])),
      antes,
    )
    const veiculoId = await conferirMotorista(client, dados.motorista_id, antes.motorista_id)

    const campos = Object.keys(CAMPOS_CONTRATACAO)
    const colunas = [...campos.map((campo) => CAMPOS_CONTRATACAO[campo].coluna), 'veiculo_id', 'atualizado_por']
    const valores = [...campos.map((campo) => dados[campo]), veiculoId, req.usuario.id]
    await client.query(
      `INSERT INTO carga_contratacao (carga_id, ${colunas.join(', ')})
       VALUES ($1, ${colunas.map((_, i) => `$${i + 2}`).join(', ')})
       ON CONFLICT (carga_id) DO UPDATE SET
         ${colunas.map((coluna) => `${coluna} = EXCLUDED.${coluna}`).join(', ')}, atualizado_em = now()`,
      [id, ...valores],
    )
    await client.query('UPDATE cargas SET atualizada_em = now() WHERE id = $1', [id])

    // RF19: campo, valor anterior e valor novo.
    const depois = await buscarCarga(id, client)
    const comparados = [...campos, 'veiculo_id']
    const alterados = comparados.filter((campo) => String(antes[campo] ?? '') !== String(depois[campo] ?? ''))
    if (alterados.length) {
      await auditar(
        client, req, 'carga_contratacao_alterada', id,
        Object.fromEntries(alterados.map((campo) => [campo, antes[campo]])),
        Object.fromEntries(alterados.map((campo) => [campo, depois[campo]])),
      )
    }
    return depois
  })
  res.json(resultado)
}))

// ---------------------------------------------------------------------
// Gerenciamento de Risco: a carga precisa estar no GR e o usuário ter o módulo.
// Como na Contratação, a tela manda o formulário inteiro.
// ---------------------------------------------------------------------
router.put('/:id/gr', tratar(async (req, res) => {
  const id = lerIdCarga(req.params.id)
  const corpo = req.body ?? {}
  const desconhecido = Object.keys(corpo).find((campo) => !CAMPOS_GR[campo])
  exigir(!desconhecido, `O campo "${desconhecido}" não pertence ao Gerenciamento de Risco.`, 403)

  const resultado = await db.transacao(async (client) => {
    const antes = await buscarCarga(id, client, { travar: true })
    exigir(antes, 'Carga não encontrada.', 404)
    exigir(antes.modulo_atual === 'gr', 'Esta carga não está no Gerenciamento de Risco: os campos do GR não podem ser alterados agora.', 403)
    exigir(temModulo(req, 'gr'), 'Você não tem permissão para alterar os campos do GR.', 403)

    const campos = Object.keys(CAMPOS_GR)
    const dados = Object.fromEntries(campos.map((campo) => [campo, lerCampo(campo, corpo[campo], CAMPOS_GR)]))
    for (const campo of ['cadastro_atua', 'cadastro_apprtc']) {
      const quando = `${campo}_em`
      if (!dados[campo]) dados[quando] = null
      else exigir(dados[quando], `Preencha o campo "${CAMPOS_GR[quando].rotulo}".`)
    }

    const colunas = [...campos.map((campo) => CAMPOS_GR[campo].coluna), 'atualizado_por']
    await client.query(
      `INSERT INTO carga_gr (carga_id, ${colunas.join(', ')})
       VALUES ($1, ${colunas.map((_, i) => `$${i + 2}`).join(', ')})
       ON CONFLICT (carga_id) DO UPDATE SET
         ${colunas.map((coluna) => `${coluna} = EXCLUDED.${coluna}`).join(', ')}, atualizado_em = now()`,
      [id, ...campos.map((campo) => dados[campo]), req.usuario.id],
    )
    await client.query('UPDATE cargas SET atualizada_em = now() WHERE id = $1', [id])

    // RF19: campo, valor anterior e valor novo.
    const depois = await buscarCarga(id, client)
    const alterados = campos.filter((campo) => String(antes[campo] ?? '') !== String(depois[campo] ?? ''))
    if (alterados.length) {
      await auditar(
        client, req, 'carga_gr_alterada', id,
        Object.fromEntries(alterados.map((campo) => [campo, antes[campo]])),
        Object.fromEntries(alterados.map((campo) => [campo, depois[campo]])),
      )
    }
    return depois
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
    if (avanco) {
      conferirSaida(carga)
      // Grava o caminhão com que a carga saiu da Contratação.
      if (origem === 'contratacao') {
        await client.query('UPDATE carga_contratacao SET veiculo_id = $1 WHERE carga_id = $2', [carga.veiculo_id, id])
      }
    }

    // Ao voltar, as áreas dos módulos seguintes ficam guardadas: aparecem em "somente leitura"
    // até a carga chegar de novo ao módulo delas.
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
    await client.query('DELETE FROM carga_gr WHERE carga_id = $1', [id])
    await client.query('DELETE FROM carga_contratacao WHERE carga_id = $1', [id])
    await client.query('DELETE FROM carga_comercial WHERE carga_id = $1', [id])
    await client.query('DELETE FROM cargas WHERE id = $1', [id])
    await auditar(client, req, 'carga_cancelada', id, carga, null, motivo)
  })
  res.json({ id })
}))

module.exports = router
