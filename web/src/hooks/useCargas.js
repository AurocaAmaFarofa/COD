import { useCallback, useEffect, useRef, useState } from 'react'
import * as cargasService from '../services/cargasService.js'

export function useCargas() {
  const [cargas, setCargas] = useState([])
  const [cancelamentos, setCancelamentos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Número do último pedido: uma resposta atrasada não pode sobrescrever uma mais nova.
  const ultimoPedido = useRef(0)

  const buscar = useCallback(async () => {
    const pedido = ++ultimoPedido.current
    try {
      const [lista, cancelados] = await Promise.all([
        cargasService.listarCargas(),
        cargasService.listarCancelamentos(),
      ])
      if (pedido !== ultimoPedido.current) return
      setCargas(lista)
      setCancelamentos(cancelados)
      setError('')
    } catch (requestError) {
      if (pedido !== ultimoPedido.current) return
      setError(requestError.message || 'Não foi possível carregar as cargas.')
    }
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      await buscar()
    } finally {
      setLoading(false)
    }
  }, [buscar])

  const executar = useCallback(async (operacao, ...args) => {
    const resultado = await operacao(...args)
    await refresh()
    return resultado
  }, [refresh])

  useEffect(() => {
    Promise.resolve().then(refresh)
  }, [refresh])

  return {
    cargas,
    cancelamentos,
    loading,
    error,
    refresh,
    // Busca em segundo plano, sem o aviso "Atualizando..." (atualização automática).
    sincronizar: buscar,
    criar: (dados) => executar(cargasService.criarCarga, dados),
    atualizar: (id, dados) => executar(cargasService.atualizarCarga, id, dados),
    salvarContratacao: (id, dados, carga) => executar(cargasService.salvarContratacao, id, dados, carga),
    salvarGr: (id, dados, carga) => executar(cargasService.salvarGr, id, dados, carga),
    mover: (id, destino) => executar(cargasService.moverCarga, id, destino),
    cancelar: (id, motivo) => executar(cargasService.cancelarCarga, id, motivo),
  }
}
