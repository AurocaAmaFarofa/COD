import { useEffect } from 'react'

// Chama "sincronizar" a cada intervalo e quando a pessoa volta para a guia.
// Com a guia escondida não busca nada.
export function useAtualizacaoAutomatica(sincronizar, segundos, ativo) {
  useEffect(() => {
    if (!ativo) return undefined
    let ocupado = false
    async function atualizar() {
      if (ocupado || document.visibilityState !== 'visible') return
      ocupado = true
      try {
        await sincronizar()
      } finally {
        ocupado = false
      }
    }
    const relogio = setInterval(atualizar, segundos * 1000)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [sincronizar, segundos, ativo])
}
