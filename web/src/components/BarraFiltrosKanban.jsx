import { useEffect, useMemo, useRef, useState } from 'react'
import { CAMPOS_DATA, FILTRO_VAZIO, filtroAtivo } from '../utils/filtroCargas.js'

const classeControle =
  'h-10 rounded-xl border border-white/15 bg-[var(--campo)] text-sm text-white outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-300/30'

// "2026-12-14" -> "14/12"
const diaCurto = (valor) => (valor ? valor.split('-').reverse().slice(0, 2).join('/') : '')

function rotuloPeriodo({ de, ate }) {
  if (de && ate) return `${diaCurto(de)} a ${diaCurto(ate)}`
  if (de) return `Desde ${diaCurto(de)}`
  if (ate) return `Até ${diaCurto(ate)}`
  return 'Período'
}

// Janela do período: abre abaixo do botão, fecha com Esc ou clique fora.
function Periodo({ filtro, onChange }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const ativo = Boolean(filtro.de || filtro.ate)

  useEffect(() => {
    if (!aberto) return undefined
    const fora = (event) => !caixa.current?.contains(event.target) && setAberto(false)
    const tecla = (event) => event.key === 'Escape' && setAberto(false)
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-haspopup="dialog"
        onClick={() => setAberto((atual) => !atual)}
        className={`${classeControle} inline-flex items-center gap-2 px-3 font-semibold active:scale-[0.98] ${ativo ? 'border-sky-300/60 text-sky-300' : 'hover:border-white/30'}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
        <span className="whitespace-nowrap">{rotuloPeriodo(filtro)}</span>
      </button>
      {aberto && (
        <div role="dialog" aria-label="Filtrar por período" className="popover-entrada cartao-forte absolute left-0 top-12 z-40 w-72 rounded-2xl border border-white/15 p-4">
          <label className="block text-xs font-semibold text-rtc-mist">
            Data usada
            <select
              value={filtro.campoData}
              onChange={(event) => onChange({ campoData: event.target.value })}
              className={`${classeControle} mt-1.5 w-full px-3`}
            >
              {CAMPOS_DATA.map((campo) => (
                <option key={campo.id} value={campo.id} className="bg-slate-900 text-white">{campo.nome}</option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-rtc-mist">
              De
              <input type="date" value={filtro.de} max={filtro.ate || undefined} onChange={(event) => onChange({ de: event.target.value })} className={`${classeControle} mt-1.5 w-full px-2`} />
            </label>
            <label className="block text-xs font-semibold text-rtc-mist">
              Até
              <input type="date" value={filtro.ate} min={filtro.de || undefined} onChange={(event) => onChange({ ate: event.target.value })} className={`${classeControle} mt-1.5 w-full px-2`} />
            </label>
          </div>
          <div className="mt-4 flex justify-between gap-2">
            <button type="button" disabled={!ativo} onClick={() => onChange({ de: '', ate: '' })} className="rounded-lg px-3 py-2 text-sm text-rtc-mist transition hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent">
              Limpar período
            </button>
            <button type="button" onClick={() => setAberto(false)} className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-200 active:scale-[0.98]">
              Pronto
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Barra de busca do Kanban: uma linha só, para o quadro continuar com quase toda a tela.
export default function BarraFiltrosKanban({ filtro, onFiltro, clientes, cargas, total, encontradas, visao, onVisao, ocultarVazios, onOcultarVazios }) {
  const campoBusca = useRef(null)
  const ativo = filtroAtivo(filtro)
  const alterar = (parcial) => onFiltro((atual) => ({ ...atual, ...parcial }))

  // Só as agências que têm carga no quadro (como cliente ou destinatário), em ordem alfabética.
  const opcoesCliente = useMemo(() => {
    const ids = new Set(cargas.flatMap((carga) => [carga.cliente_id, carga.destinatario_id]))
    if (filtro.clienteId) ids.add(filtro.clienteId)
    return clientes.filter((cliente) => ids.has(cliente.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [cargas, clientes, filtro.clienteId])

  // Atalho "/" leva para a busca (fora de campos de texto).
  useEffect(() => {
    function atalho(event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      campoBusca.current?.focus()
    }
    document.addEventListener('keydown', atalho)
    return () => document.removeEventListener('keydown', atalho)
  }, [])

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rtc-mist/70">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={campoBusca}
            type="search"
            value={filtro.texto}
            onChange={(event) => alterar({ texto: event.target.value })}
            onKeyDown={(event) => event.key === 'Escape' && alterar({ texto: '' })}
            placeholder="Buscar nº, cliente, destinatário, mercadoria, motorista ou placa"
            aria-label="Buscar cargas"
            className={`${classeControle} w-full pl-9 pr-10 placeholder:text-rtc-mist/55 [&::-webkit-search-cancel-button]:hidden`}
          />
          {filtro.texto ? (
            <button type="button" onClick={() => alterar({ texto: '' })} aria-label="Limpar busca" className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-lg leading-none text-rtc-mist transition hover:bg-white/10 hover:text-white">×</button>
          ) : (
            <kbd aria-hidden="true" className="pointer-events-none absolute hidden md:block right-3 top-1/2 -translate-y-1/2 rounded border border-white/15 px-1.5 text-[11px] text-rtc-mist/60">/</kbd>
          )}
        </div>

        <select
          value={filtro.clienteId}
          onChange={(event) => alterar({ clienteId: event.target.value })}
          aria-label="Filtrar por cliente ou destinatário"
          className={`${classeControle} w-full min-w-0 px-3 sm:w-auto sm:max-w-[220px] ${filtro.clienteId ? 'border-sky-300/60 font-semibold text-sky-300' : 'hover:border-white/30'}`}
        >
          <option value="" className="bg-slate-900 text-white">Todos os clientes</option>
          {opcoesCliente.map((cliente) => (
            <option key={cliente.id} value={cliente.id} className="bg-slate-900 text-white">{cliente.nome}</option>
          ))}
        </select>

        <Periodo filtro={filtro} onChange={alterar} />

        {visao === 'quadro' && (
          <label
            title={ativo ? undefined : 'Funciona quando há uma busca ou filtro'}
            className={`inline-flex h-10 cursor-pointer select-none items-center gap-2 rounded-xl px-2 text-sm text-rtc-mist transition hover:text-white ${ativo ? '' : 'cursor-not-allowed opacity-50 hover:text-rtc-mist'}`}
          >
            <input type="checkbox" role="switch" checked={ocultarVazios} disabled={!ativo} onChange={(event) => onOcultarVazios(event.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full bg-white/15 transition peer-checked:bg-sky-300 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-300/50 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-[var(--superficie)] after:shadow after:transition-transform peer-checked:after:translate-x-4" />
            <span className="whitespace-nowrap">
              <span className="hidden xl:inline">Só módulos com resultado</span>
              <span className="xl:hidden">Só com resultado</span>
            </span>
          </label>
        )}

        <div role="group" aria-label="Forma de exibir" className="ml-auto inline-flex h-10 rounded-xl border border-white/15 bg-[var(--campo)] p-1">
          {[
            ['quadro', 'Quadro', <path key="q" d="M4 4h5v16H4zM10.5 4h5v10h-5zM17 4h3v13h-3z" />],
            ['lista', 'Lista', <path key="l" d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />],
          ].map(([id, nome, icone]) => (
            <button
              key={id}
              type="button"
              aria-pressed={visao === id}
              onClick={() => onVisao(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition active:scale-[0.97] ${visao === id ? 'bg-sky-300 text-slate-950 shadow' : 'text-rtc-mist hover:text-white'}`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">{icone}</svg>
              {nome}
            </button>
          ))}
        </div>
      </div>

      {ativo && (
        <p aria-live="polite" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-rtc-mist">
          <span>
            <strong className="font-bold text-white">{encontradas}</strong> de {total} {total === 1 ? 'carga' : 'cargas'}
          </span>
          <button type="button" onClick={() => onFiltro(FILTRO_VAZIO)} className="font-semibold text-sky-300 underline-offset-4 hover:underline">
            Limpar filtros
          </button>
        </p>
      )}
    </div>
  )
}
