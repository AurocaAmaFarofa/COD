import { useCallback, useEffect, useState } from 'react'
import { listarClientes } from '../services/clientesService.js'
import { listarMotoristas, listarProprietarios, listarVeiculos } from '../services/frotaService.js'
import { listarMercadorias } from '../services/mercadoriasService.js'

const vazio = { clientes: [], motoristas: [], proprietarios: [], veiculos: [], mercadorias: [] }

export function useCatalogos() {
  const [dados, setDados] = useState(vazio)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [clientes, motoristas, proprietarios, veiculos, mercadorias] = await Promise.all([
        listarClientes(),
        listarMotoristas(),
        listarProprietarios(),
        listarVeiculos(),
        listarMercadorias(),
      ])
      setDados({ clientes, motoristas, proprietarios, veiculos, mercadorias })
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível carregar os cadastros.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(refresh)
  }, [refresh])

  return { ...dados, loading, error, refresh }
}
