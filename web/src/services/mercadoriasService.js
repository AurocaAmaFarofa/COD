import { apiRequest } from './api.js'

// Mercadorias (só o nome). Exclusão: modo "inativar" (guarda o registro) ou "excluir" (apaga de vez).
export const listarMercadorias = () => apiRequest('/mercadorias')
export const criarMercadoria = (dados) => apiRequest('/mercadorias', { method: 'POST', body: dados })
export const atualizarMercadoria = (id, dados) => apiRequest(`/mercadorias/${id}`, { method: 'PUT', body: dados })
export const excluirMercadoria = (id, modo) => apiRequest(`/mercadorias/${id}?modo=${modo}`, { method: 'DELETE' })
