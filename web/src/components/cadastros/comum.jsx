import { useMemo, useState } from 'react'
import { filtrarPorTexto } from '../../utils/busca.js'
import { botaoPrimario, botaoSecundario } from './estilos.js'

// Moldura do formulário de cadastro (lado esquerdo da página).
export function FormularioCadastro({ titulo, editando, onCancelarEdicao, onSubmit, erro, salvando, rotuloSalvar, children }) {
  return (
    <form onSubmit={onSubmit} noValidate className="cartao space-y-4 rounded-2xl p-5">
      <h2 className="font-semibold text-white">{titulo}</h2>
      {children}
      {erro && <p role="alert" className="text-sm text-rose-300">{erro}</p>}
      {/* Editando: "Cancelar edição" fica ao lado do "Salvar alterações" (1/3 e 2/3 da largura). */}
      <div className={editando ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3' : ''}>
        {editando && (
          <button type="button" onClick={onCancelarEdicao} disabled={salvando} className={botaoSecundario}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4 shrink-0">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
            <span className="truncate">Cancelar edição</span>
          </button>
        )}
        <button type="submit" disabled={salvando} className={botaoPrimario}>
          {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : rotuloSalvar}
        </button>
      </div>
    </form>
  )
}

// Lista de registros cadastrados (lado direito da página), com pesquisa por texto e
// altura limitada: com muitos cadastros a lista rola por dentro, sem esticar a página.
//   itens: registros; textos(item): onde procurar; renderItem(item): como mostrar cada um.
export function ListaCadastro({ titulo, loading, erro, onRefresh, vazio, itens, textos, renderItem, placeholder = 'Pesquisar' }) {
  const [termo, setTermo] = useState('')
  const filtrados = useMemo(() => filtrarPorTexto(itens, termo, textos), [itens, termo, textos])

  let mensagem = ''
  if (!loading && !itens.length) mensagem = vazio
  else if (!loading && !filtrados.length) mensagem = `Nada encontrado para "${termo.trim()}".`

  return (
    <section className="cartao rounded-2xl p-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-white">{titulo}</h2>
          <p className="mt-1 text-xs text-slate-400">
            {loading
              ? 'Carregando...'
              : termo.trim()
                ? `${filtrados.length} de ${itens.length} registro(s)`
                : `${itens.length} registro(s) · selecione um para editar`}
          </p>
        </div>
        <button type="button" onClick={onRefresh} className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 hover:bg-white/10">
          Atualizar lista
        </button>
      </header>
      {erro && <p role="alert" className="mb-3 text-sm text-rose-300">{erro}</p>}
      <label className="relative mb-3 block">
        <span className="sr-only">{placeholder}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          type="search"
          value={termo}
          onChange={(event) => setTermo(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-white/15 bg-slate-950/50 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-300"
        />
      </label>
      <div className="scrollbar-fino max-h-[26rem] space-y-2 overflow-y-auto pr-1">
        {filtrados.map(renderItem)}
        {mensagem && <p className="py-8 text-center text-sm text-slate-500">{mensagem}</p>}
      </div>
    </section>
  )
}

// miniatura: desenho opcional à esquerda (ex.: o caminhão na lista de caminhões).
export function ItemCadastro({ titulo, detalhes = [], onEditar, onExcluir, rotuloExcluir = 'Excluir', miniatura, selecionado = false }) {
  return (
    <article className={`cartao flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 ${selecionado ? 'ring-2 ring-sky-300' : ''}`}>
      {miniatura && <div className="hidden h-12 w-28 shrink-0 items-end sm:flex">{miniatura}</div>}
      <div className="min-w-0 flex-1">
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
