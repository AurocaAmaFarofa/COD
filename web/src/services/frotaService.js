import { apiRequest } from './api.js'

// Motoristas, proprietários, veículos e a pesquisa de cidades (lista do IBGE, pelo back-end).
// Exclusão: modo "inativar" (guarda o registro) ou "excluir" (apaga de vez).

export const listarMotoristas = () => apiRequest('/motoristas')
export const criarMotorista = (dados) => apiRequest('/motoristas', { method: 'POST', body: dados })
export const atualizarMotorista = (id, dados) => apiRequest(`/motoristas/${id}`, { method: 'PUT', body: dados })
export const excluirMotorista = (id, modo) => apiRequest(`/motoristas/${id}?modo=${modo}`, { method: 'DELETE' })

export const listarProprietarios = () => apiRequest('/proprietarios')
export const criarProprietario = (dados) => apiRequest('/proprietarios', { method: 'POST', body: dados })
export const atualizarProprietario = (id, dados) => apiRequest(`/proprietarios/${id}`, { method: 'PUT', body: dados })
export const excluirProprietario = (id, modo) => apiRequest(`/proprietarios/${id}?modo=${modo}`, { method: 'DELETE' })

export const listarVeiculos = () => apiRequest('/veiculos')
export const criarVeiculo = (dados) => apiRequest('/veiculos', { method: 'POST', body: dados })
export const atualizarVeiculo = (id, dados) => apiRequest(`/veiculos/${id}`, { method: 'PUT', body: dados })
export const excluirVeiculo = (id, modo) => apiRequest(`/veiculos/${id}?modo=${modo}`, { method: 'DELETE' })

export const buscarCidades = (termo, signal) =>
  apiRequest(`/cidades?busca=${encodeURIComponent(termo)}`, { signal })
