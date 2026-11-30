import { botaoPrimario } from './estilos.js'

// Moldura do formulário de cadastro (lado esquerdo da página).
export function FormularioCadastro({ titulo, editando, onCancelarEdicao, onSubmit, erro, salvando, rotuloSalvar, children }) {
  return (
    <form onSubmit={onSubmit} noValidate className="cartao space-y-4 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-white">{titulo}</h2>
        {editando && (
          <button type="button" onClick={onCancelarEdicao} className="cursor-pointer text-xs text-slate-400 hover:text-white">
            Cancelar edição
          </button>
        )}
      </div>
      {children}
      {erro && <p role="alert" className="text-sm text-rose-300">{erro}</p>}
      <button type="submit" disabled={salvando} className={botaoPrimario}>
        {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : rotuloSalvar}
      </button>
    </form>
  )
}

// Lista de registros cadastrados (lado direito da página).
export function ListaCadastro({ titulo, loading, erro, onRefresh, vazio, quantidade, children }) {
  return (
    <section className="cartao rounded-2xl p-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-white">{titulo}</h2>
          <p className="mt-1 text-xs text-slate-400">{loading ? 'Carregando...' : 'Selecione um registro para editar.'}</p>
        </div>
        <button type="button" onClick={onRefresh} className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 hover:bg-white/10">
          Atualizar lista
        </button>
      </header>
      {erro && <p role="alert" className="mb-3 text-sm text-rose-300">{erro}</p>}
      <div className="space-y-2">
        {children}
        {!loading && !quantidade && <p className="py-8 text-center text-sm text-slate-500">{vazio}</p>}
      </div>
    </section>
  )
}

export function ItemCadastro({ titulo, detalhes = [], onEditar, onExcluir, rotuloExcluir = 'Excluir' }) {
  return (
    <article className="cartao flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{titulo}</p>
        {detalhes.filter(Boolean).map((linha) => (
          <p key={linha} className="mt-1 text-xs text-slate-400">{linha}</p>
        ))}
      </div>
      <div className="flex gap-1">
        <button type="button" onClick={onEditar} className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-sky-200 hover:bg-sky-300/10">Editar</button>
        {onExcluir && (
          <button type="button" onClick={onExcluir} className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-400/10">{rotuloExcluir}</button>
        )}
      </div>
    </article>
  )
}

// Botão de lupa ao lado de um campo (mesmo visual do campo de cliente na carga).
export function BotaoLupa({ rotulo, onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={rotulo}
      title={rotulo}
      className="mt-1.5 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md bg-blue-600 p-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </svg>
    </button>
  )
}
