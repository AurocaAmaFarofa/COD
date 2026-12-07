import { useCallback, useEffect, useState } from 'react'
import { listarClientes } from '../services/clientesService.js'
import { listarMotoristas, listarProprietarios, listarVeiculos } from '../services/frotaService.js'
import { listarMercadorias } from '../services/mercadoriasService.js'

const vazio = { clientes: [], motoristas: [], proprietarios: [], veiculos: [], mercadorias: [] }

export function useCatalogos() {
  const [dados, setDados] = useState(vazio)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const buscar = useCallback(async () => {
    const [clientes, motoristas, proprietarios, veiculos, mercadorias] = await Promise.all([
      listarClientes(),
      listarMotoristas(),
      listarProprietarios(),
      listarVeiculos(),
      listarMercadorias(),
    ])
    setDados({ clientes, motoristas, proprietarios, veiculos, mercadorias })
    setError('')
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      await buscar()
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível carregar os cadastros.')
    } finally {
      setLoading(false)
    }
  }, [buscar])

  // Em segundo plano: se falhar, mantém o que já está na tela e tenta de novo depois.
  const sincronizar = useCallback(() => buscar().catch(() => {}), [buscar])

  useEffect(() => {
    Promise.resolve().then(refresh)
  }, [refresh])

  return { ...dados, loading, error, refresh, sincronizar }
}
