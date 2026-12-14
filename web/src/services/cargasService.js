import { apiRequest } from './api.js'
import { getMe } from './authService.js'
import {
  validarCancelamento,
  validarContratacao,
  validarCriacaoCarga,
  validarEdicaoCarga,
  validarGr,
  validarMovimento,
} from '../utils/regras.js'

// As validações daqui só avisam mais cedo; o back-end confere tudo de novo (RN08).

// Cargas em andamento (as finalizadas e canceladas saem desta lista, RF07 e RF14).
export function listarCargas() {
  return apiRequest('/cargas')
}

// Registro das cargas canceladas, usado pelo dashboard (a carga em si é excluída, RF14).
export function listarCancelamentos() {
  return apiRequest('/cargas/cancelamentos')
}

export function buscarCarga(id) {
  return apiRequest(`/cargas/${id}`)
}

export async function criarCarga(dados) {
  validarCriacaoCarga(await getMe(), dados)
  return apiRequest('/cargas', { method: 'POST', body: dados })
}

export async function atualizarCarga(id, dados, carga) {
  if (carga) validarEdicaoCarga(await getMe(), carga, dados)
  return apiRequest(`/cargas/${id}`, { method: 'PATCH', body: dados })
}

// Área da Contratação: manda o formulário inteiro.
export async function salvarContratacao(id, dados, carga) {
  if (carga) validarContratacao(await getMe(), carga, dados)
  return apiRequest(`/cargas/${id}/contratacao`, { method: 'PUT', body: dados })
}

// Área do Gerenciamento de Risco: manda o formulário inteiro.
export async function salvarGr(id, dados, carga) {
  if (carga) validarGr(await getMe(), carga, dados)
  return apiRequest(`/cargas/${id}/gr`, { method: 'PUT', body: dados })
}

// Arrastar a carga entre colunas.
export async function moverCarga(id, destino, carga) {
  if (carga) validarMovimento(await getMe(), carga, destino)
  return apiRequest(`/cargas/${id}/mover`, { method: 'POST', body: { modulo: destino } })
}

// RF14: a carga é excluída do sistema; o cancelamento fica registrado para o dashboard.
export async function cancelarCarga(id, motivo = '') {
  validarCancelamento(await getMe())
  return apiRequest(`/cargas/${id}/cancelar`, { method: 'POST', body: { motivo } })
}

// Histórico da carga (eventos da auditoria em linguagem de quem usa o quadro) e quantos
// eventos de outras pessoas o usuário ainda não viu.
export function listarHistorico(id) {
  return apiRequest(`/cargas/${id}/historico`)
}

export function marcarHistoricoVisto(id) {
  return apiRequest(`/cargas/${id}/historico/visto`, { method: 'POST' })
}
