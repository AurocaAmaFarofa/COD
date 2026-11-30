import { useState } from 'react'

// Exclusão de cadastro com duas saídas:
//  - inativar: some das listas, mas fica guardado (e volta se for cadastrado de novo);
//  - excluir: apaga de vez, sem volta.
export default function ExcluirDialog({ titulo, nome, efeitos, onConfirmar, onCancelar }) {
  const [modo, setModo] = useState('inativar')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  async function confirmar(event) {
    event.preventDefault()
    setCarregando(true)
    setErro('')
    try {
      await onConfirmar(modo)
    } catch (error) {
      setErro(error.message || 'Não foi possível concluir a exclusão.')
      setCarregando(false)
    }
  }

  const opcao = (valor, rotulo, descricao) => (
    <label className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${
      modo === valor
        ? valor === 'excluir' ? 'border-rose-300/60 bg-rose-400/10' : 'border-sky-300/60 bg-sky-300/10'
        : 'border-white/10 hover:bg-white/5'
    }`}>
      <input type="radio" name="modo" value={valor} checked={modo === valor} onChange={() => setModo(valor)} className="mt-1 accent-sky-300" />
      <span>
        <span className="block text-sm font-semibold">{rotulo}</span>
        <span className="block text-xs text-slate-400">{descricao}</span>
      </span>
    </label>
  )

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <form onSubmit={confirmar} className="w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-slate-900 p-6 text-white shadow-2xl">
        <div>
          <h2 className="text-lg font-bold">{titulo}</h2>
          <p className="mt-1 text-sm text-slate-300">{nome}</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="sr-only">Como excluir</legend>
          {opcao('inativar', 'Deixar inativo', 'Some das listas, mas o histórico fica guardado. Cadastrar de novo o mesmo documento reativa o registro.')}
          {opcao('excluir', 'Excluir permanentemente', 'Apaga do sistema de vez. Não dá para desfazer.')}
        </fieldset>
        {efeitos && <p className="text-xs text-amber-200">{efeitos}</p>}
        {erro && <p role="alert" className="rounded-lg bg-rose-950/50 px-3 py-2 text-sm text-rose-200">{erro}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancelar} className="cursor-pointer rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-white/10">Voltar</button>
          <button
            type="submit"
            disabled={carregando}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
              modo === 'excluir' ? 'bg-rose-400 text-slate-950 hover:bg-rose-300' : 'bg-sky-300 text-slate-950 hover:bg-sky-200'
            }`}
          >
            {carregando ? 'Aguarde...' : modo === 'excluir' ? 'Excluir permanentemente' : 'Deixar inativo'}
          </button>
        </div>
      </form>
    </div>
  )
}
