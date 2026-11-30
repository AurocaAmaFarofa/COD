import { apiRequest } from './api.js'
import { validarCliente } from '../utils/regras.js'

export function listarClientes() {
  return apiRequest('/clientes')
}

// Corpo: nome, cnpj, email, remetente, destinatario, template, contatos[] e
// locais[] ({ id?, nome, cidade_id, padrao }).
export function criarCliente(dados) {
  validarCliente(dados, dados.locais)
  return apiRequest('/clientes', { method: 'POST', body: dados })
}

// modo: "inativar" (guarda o registro) ou "excluir" (apaga de vez).
export function excluirCliente(id, modo) {
  return apiRequest(`/clientes/${id}?modo=${modo}`, { method: 'DELETE' })
}

export function atualizarCliente(id, dados) {
  validarCliente(dados, dados.locais)
  return apiRequest(`/clientes/${id}`, { method: 'PUT', body: dados })
}
