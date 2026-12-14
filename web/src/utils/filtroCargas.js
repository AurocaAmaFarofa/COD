import { filtrarPorTexto } from './busca.js'

// Filtros do Kanban. Tudo roda na tela, sobre as cargas que já estão carregadas.
export const FILTRO_VAZIO = { texto: '', clienteId: '', campoData: 'dia_embarque', de: '', ate: '' }

export const CAMPOS_DATA = [
  { id: 'dia_embarque', nome: 'Dia do embarque' },
  { id: 'criada_em', nome: 'Criação da carga' },
  { id: 'data_limite_entrega', nome: 'Limite de entrega' },
]

export const filtroAtivo = (filtro) => Boolean(filtro.texto.trim() || filtro.clienteId || filtro.de || filtro.ate)

// "2026-12-14T13:00:00Z" ou "2026-12-14" -> "2026-12-14" no dia local (o mesmo que a tela mostra).
function diaDe(valor) {
  if (!valor) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor
  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return ''
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

// Textos em que a busca procura: número, cliente, destinatário, local, mercadoria, motorista, placa e rota.
export function textosDaCarga(carga, clientes) {
  const cliente = clientes.find((item) => item.id === carga.cliente_id)
  const destinatario = clientes.find((item) => item.id === carga.destinatario_id)
  const local = cliente?.locais?.find((item) => item.id === carga.local_embarque_id)
  return [
    carga.id,
    cliente?.nome,
    destinatario?.nome,
    local?.descricao,
    carga.mercadoria_nome,
    carga.tipo_carga,
    carga.motorista_nome,
    carga.placa_veiculo,
    carga.rota,
  ].filter(Boolean)
}

export function filtrarCargas(cargas, filtro, clientes) {
  let lista = cargas
  if (filtro.clienteId) {
    // A agência aparece tanto como cliente quanto como destinatário da carga.
    lista = lista.filter((carga) => carga.cliente_id === filtro.clienteId || carga.destinatario_id === filtro.clienteId)
  }
  if (filtro.de || filtro.ate) {
    lista = lista.filter((carga) => {
      const dia = diaDe(carga[filtro.campoData])
      if (!dia) return false
      return (!filtro.de || dia >= filtro.de) && (!filtro.ate || dia <= filtro.ate)
    })
  }
  return filtrarPorTexto(lista, filtro.texto, (carga) => textosDaCarga(carga, clientes))
}
