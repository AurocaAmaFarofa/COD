// Cargas e clientes ainda usam dados simulados; autenticação já usa a API real.
export const USE_MOCK = true
// Em dev o Vite repassa /api para o back-end (vite.config.js); em produção o Nginx faz isso.
const API_BASE_URL = (import.meta.env?.VITE_API_URL ?? '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status, dados = null) {
    super(message)
    this.status = status
    this.dados = dados
  }
}

// Ações sensíveis do admin pedem um código enviado por e-mail (RF17). Quando a API
// responde "verificação necessária", chamamos o verificador registrado pela tela (abre o
// modal do código) e, se o código for confirmado, repetimos o pedido uma vez.
let verificador = null
let verificacaoEmAndamento = null
export function definirVerificador(funcao) {
  verificador = funcao
  return () => {
    if (verificador === funcao) verificador = null
  }
}

export async function apiRequest(path, opcoes = {}) {
  try {
    return await requisicao(path, opcoes)
  } catch (error) {
    if (error.status !== 403 || error.dados?.verificacao !== 'necessaria' || !verificador || opcoes.repetida) {
      throw error
    }
    // Vários pedidos ao mesmo tempo compartilham um único modal.
    verificacaoEmAndamento ??= Promise.resolve(verificador()).finally(() => {
      verificacaoEmAndamento = null
    })
    const confirmado = await verificacaoEmAndamento
    if (!confirmado) throw new ApiError('Ação cancelada: o código do e-mail não foi confirmado.', 403)
    return requisicao(path, { ...opcoes, repetida: true })
  }
}

async function requisicao(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      signal,
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor.', 0)
  }

  if (!response.ok) {
    const texto = await response.text()
    let mensagem = texto
    let dados = null
    try {
      dados = JSON.parse(texto)
      mensagem = dados.erro ?? texto
    } catch {
      // resposta não é JSON
    }
    throw new ApiError(mensagem || `Falha na API (${response.status})`, response.status, dados)
  }

  if (response.status === 204) return null
  return response.json()
}

export function simularLatencia(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
