import { useCallback, useEffect, useState } from 'react'
import CargaModal from './CargaModal.jsx'

// O que, mudando no servidor, exige redesenhar o modal.
const versao = (carga) => `${carga.atualizada_em}|${carga.padrao_embarque}|${carga.veiculo_id}`

// Controla o modal aberto durante a atualização automática:
// - sem nada sendo editado, o modal acompanha o servidor;
// - com edição em andamento, o que foi digitado fica na tela, um aviso aparece e o
//   salvamento é bloqueado, para não sobrescrever a alteração da outra pessoa.
// "carga" é a versão mais recente (undefined quando ela saiu do quadro).
export default function CargaAberta({ carga, operacoes, notify, onClose, ...props }) {
  const [exibida, setExibida] = useState(carga)
  const [emEdicao, setEmEdicao] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const mudouFora = Boolean(exibida) && (!carga || versao(carga) !== versao(exibida))

  // Ajuste durante a renderização (padrão do React para estado derivado de props).
  if (carga && !salvando && (!exibida || (mudouFora && !emEdicao))) setExibida(carga)

  const removida = Boolean(exibida) && !carga && !emEdicao && !salvando
  useEffect(() => {
    if (!removida) return
    notify('Esta carga saiu do quadro: foi cancelada ou removida por outra pessoa.', 'error')
    onClose()
  }, [removida, notify, onClose])

  // Salvamento do próprio usuário: o modal passa direto para a versão gravada.
  const gravar = useCallback(async (operacao, ...args) => {
    setSalvando(true)
    try {
      const gravada = await operacao(...args)
      if (gravada?.atualizada_em) setExibida(gravada)
      return gravada
    } finally {
      setSalvando(false)
    }
  }, [])

  if (!exibida) return null

  const desatualizada = mudouFora && emEdicao && !salvando

  return (
    <CargaModal
      {...props}
      key={versao(exibida)}
      carga={exibida}
      notify={notify}
      onClose={onClose}
      onEdicao={setEmEdicao}
      bloqueado={desatualizada}
      operacoes={{
        atualizar: (...args) => gravar(operacoes.atualizar, ...args),
        salvarContratacao: (...args) => gravar(operacoes.salvarContratacao, ...args),
        salvarGr: (...args) => gravar(operacoes.salvarGr, ...args),
        cancelar: (...args) => gravar(operacoes.cancelar, ...args),
      }}
      aviso={desatualizada && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/40 bg-amber-400/15 px-4 py-3 text-sm text-amber-200">
          <p className="flex-1">
            {carga
              ? 'Outra pessoa alterou esta carga enquanto você editava. Para não sobrescrever, o salvamento foi bloqueado.'
              : 'Esta carga foi cancelada ou removida por outra pessoa. Nada do que você digitou será salvo.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (!carga) return onClose()
              setEmEdicao(false)
              setExibida(carga)
            }}
            className="rounded-lg border border-amber-300/50 px-3 py-1.5 font-semibold hover:bg-amber-400/20"
          >
            {carga ? 'Descartar e recarregar' : 'Fechar'}
          </button>
        </div>
      )}
    />
  )
}
