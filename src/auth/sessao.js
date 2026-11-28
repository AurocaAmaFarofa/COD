const jwt = require('jsonwebtoken')
const db = require('../db')
const usuarios = require('./usuarios')

const COOKIE = 'rtc_sessao'
// Prova de que o admin confirmou um código por e-mail há pouco (RF17). Só vai para /api/admin.
const COOKIE_VERIFICADO = 'rtc_verificado'
const VERIFICADO_MINUTOS = 10
const CAMINHO_VERIFICADO = '/api/admin'
const DURACAO_HORAS = Number(process.env.SESSAO_HORAS || 8)
// Algoritmo fixo: o servidor nunca aceita um token assinado de outra forma.
const ALGORITMO = 'HS256'

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET ausente ou curto demais (mínimo 32 caracteres) no .env')
}

function opcoesCookie() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
}

// "v" é a versão do token do usuário (usuarios.token_versao). Quando ela sobe, todos os
// tokens emitidos antes deixam de valer: é assim que o logout e o desligamento revogam sessões.
function criarSessao(res, usuario) {
  const token = jwt.sign({ sub: String(usuario.id), v: usuario.token_versao ?? 0 }, process.env.JWT_SECRET, {
    algorithm: ALGORITMO,
    expiresIn: `${DURACAO_HORAS}h`,
  })
  res.cookie(COOKIE, token, { ...opcoesCookie(), maxAge: DURACAO_HORAS * 3600 * 1000 })
}

function encerrarSessao(res) {
  res.clearCookie(COOKIE, opcoesCookie())
  res.clearCookie(COOKIE_VERIFICADO, { ...opcoesCookie(), path: CAMINHO_VERIFICADO })
}

// ---------------------------------------------------------------------
// Verificação recente (RF17): depois de confirmar o código do e-mail, o admin tem
// alguns minutos para fazer ações sensíveis sem pedir outro código.
// O cookie carrega a versão do token: logout ou troca de papel também o invalidam.
// ---------------------------------------------------------------------
function marcarVerificado(res, usuario) {
  const token = jwt.sign(
    { sub: String(usuario.id), v: usuario.token_versao ?? 0, tipo: 'acao_sensivel' },
    process.env.JWT_SECRET,
    { algorithm: ALGORITMO, expiresIn: `${VERIFICADO_MINUTOS}m` },
  )
  res.cookie(COOKIE_VERIFICADO, token, {
    ...opcoesCookie(),
    path: CAMINHO_VERIFICADO,
    // strict: o cookie não acompanha nenhum pedido que comece em outro site.
    sameSite: 'strict',
    maxAge: VERIFICADO_MINUTOS * 60 * 1000,
  })
  return new Date(Date.now() + VERIFICADO_MINUTOS * 60 * 1000)
}

// Retorna quando a verificação expira (Date) ou null se não há verificação válida.
function lerVerificacao(req) {
  const token = req.cookies?.[COOKIE_VERIFICADO]
  if (!token || !req.usuario) return null
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITMO] })
    const valido = payload.tipo === 'acao_sensivel'
      && payload.sub === String(req.usuario.id)
      && payload.v === req.usuario.token_versao
    return valido ? new Date(payload.exp * 1000) : null
  } catch {
    return null
  }
}

function lerToken(req) {
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITMO] })
  } catch {
    return null
  }
}

// Invalida todas as sessões abertas do usuário (em qualquer navegador).
// Aceita um client de transação para rodar junto com outra alteração.
async function revogarSessoes(usuarioId, client = db) {
  await client.query('UPDATE usuarios SET token_versao = token_versao + 1 WHERE id = $1', [usuarioId])
}

// Confere se o usuário ainda pode acessar: conta ativa, e-mail na allowlist e ao menos
// um módulo ativo (RF15). Retorna { usuario, modulos } ou null.
async function verificarAcesso(usuario) {
  if (!usuario?.ativo) return null
  if (!(await usuarios.buscarPermissao(usuario.email))) return null
  const modulos = await usuarios.listarModulos(usuario.id)
  if (!modulos.length) return null
  return { usuario, modulos }
}

// Middleware: exige sessão válida. Revalida no banco a cada requisição, então tirar o
// e-mail da allowlist ou desativar a conta corta o acesso na hora.
async function exigirLogin(req, res, next) {
  try {
    const payload = lerToken(req)
    if (!payload) {
      encerrarSessao(res)
      return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' })
    }

    const usuario = await usuarios.buscarPorId(payload.sub)
    // Token de uma versão antiga (logout, desativação ou troca de papel depois que ele foi emitido).
    const versaoOk = usuario && payload.v === usuario.token_versao
    const acesso = versaoOk ? await verificarAcesso(usuario) : null
    if (!acesso) {
      encerrarSessao(res)
      return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' })
    }

    req.usuario = acesso.usuario
    req.modulos = acesso.modulos
    next()
  } catch (error) {
    next(error)
  }
}

// Middleware: só administradores passam. Usar sempre depois de exigirLogin.
// A checagem é feita no servidor; esconder o menu no front não basta.
function exigirAdmin(req, res, next) {
  if (req.usuario?.papel !== 'admin') {
    return res.status(403).json({ erro: 'Acesso restrito a administradores.' })
  }
  next()
}

module.exports = {
  criarSessao,
  encerrarSessao,
  lerToken,
  revogarSessoes,
  verificarAcesso,
  exigirLogin,
  exigirAdmin,
  marcarVerificado,
  lerVerificacao,
}
