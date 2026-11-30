import { useCallback, useEffect, useState } from 'react'
import { listarClientes } from '../services/clientesService.js'
import { listarMotoristas, listarProprietarios, listarVeiculos } from '../services/frotaService.js'

const vazio = { clientes: [], motoristas: [], proprietarios: [], veiculos: [] }

export function useCatalogos() {
  const [dados, setDados] = useState(vazio)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [clientes, motoristas, proprietarios, veiculos] = await Promise.all([
        listarClientes(),
        listarMotoristas(),
        listarProprietarios(),
        listarVeiculos(),
      ])
      setDados({ clientes, motoristas, proprietarios, veiculos })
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
