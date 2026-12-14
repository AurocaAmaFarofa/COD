import { MODULOS_ATIVOS } from '../config/modulos.js'

export function formatarData(data) {
  if (!data) return '—'
  // "AAAA-MM-DD" sozinho seria lido como meia-noite em UTC e, no Brasil, viraria o dia anterior.
  const soDia = typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data)
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(soDia ? `${data}T00:00:00` : data))
}

export function nomeModulo(id) {
  return MODULOS_ATIVOS.find((modulo) => modulo.id === id)?.nome ?? id
}

// Peso da carga em kg: 9000 -> "9.000 kg".
export function pesoKg(valor) {
  if (valor == null || valor === '') return 'Sem peso'
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 }).format(Number(valor))} kg`
}

// Peso que vale para a carga: com "pesos diferentes", o peso final da Contratação (quando já informado).
export function pesoDaCarga(carga) {
  const final = carga?.peso_tipo === 'pesos diferentes' && carga.peso_final !== '' && carga.peso_final != null
  return final ? carga.peso_final : carga?.peso_kg
}

// Carrocerias aceitas pela carga, em texto ("Sider, Baú"). Aceita o formato antigo (uma só).
export function carroceriasDaCarga(carga) {
  const lista = Array.isArray(carga?.tipo_carroceria) ? carga.tipo_carroceria : [carga?.tipo_carroceria].filter(Boolean)
  return lista.join(', ')
}

export function moeda(valor) {
  if (valor == null || valor === '') return '—'
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor))
}
