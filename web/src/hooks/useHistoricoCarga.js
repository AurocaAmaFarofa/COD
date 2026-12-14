import { useEffect, useState } from 'react'
import { listarHistorico, marcarHistoricoVisto } from '../services/cargasService.js'

// Histórico da carga: busca quando a carga abre e sempre que ela muda no servidor.
// Com o painel aberto, tudo o que chegou passa a ser "visto" para este usuário.
export function useHistoricoCarga(cargaId, versao, aberto) {
  const [estado, setEstado] = useState({ itens: null, naoVistos: 0, erro: '' })

  useEffect(() => {
    if (!cargaId) return undefined
    let cancelado = false
    listarHistorico(cargaId)
      .then((resposta) => !cancelado && setEstado({ itens: resposta.itens, naoVistos: resposta.nao_vistos, erro: '' }))
      .catch((erro) => !cancelado && setEstado((atual) => ({ ...atual, erro: erro.message || 'Não foi possível carregar o histórico.' })))
    return () => {
      cancelado = true
    }
  }, [cargaId, versao])

  useEffect(() => {
    if (!aberto || !estado.naoVistos || !cargaId) return
    // O número some na hora; o "Novo" dos itens continua até a próxima vez que o painel abrir.
    marcarHistoricoVisto(cargaId)
      .then(() => setEstado((atual) => ({ ...atual, naoVistos: 0 })))
      .catch(() => {})
  }, [aberto, estado.naoVistos, cargaId])

  return estado
}
