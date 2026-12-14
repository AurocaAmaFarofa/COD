import { useCallback, useEffect, useState } from 'react'
import { corDoModulo } from '../config/coresModulos.js'
import { MODULOS } from '../config/modulos.js'
import { formatarData, moeda, pesoKg } from '../utils/formatadores.js'

const DURACAO_MS = 320
const nomeDoModulo = (id) => MODULOS.find((modulo) => modulo.id === id)?.nome ?? id

export function BotaoHistorico({ aberto, naoVistos, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aberto}
      aria-label={naoVistos ? `Histórico: ${naoVistos} ${naoVistos === 1 ? 'novidade' : 'novidades'}` : 'Histórico'}
      className={`relative inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition active:scale-[0.97] ${
        aberto ? 'bg-sky-300 text-slate-950' : 'bg-white/10 text-rtc-mist hover:bg-white/20 hover:text-white'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </svg>
      <span className="hidden sm:inline">Histórico</span>
      {naoVistos > 0 && (
        <span aria-hidden="true" className="selo-novidade grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold leading-none text-[#fff] ring-2 ring-[var(--superficie)]">
          {naoVistos > 99 ? '99+' : naoVistos}
        </span>
      )}
    </button>
  )
}

// ---------------------------------------------------------------------
// Textos do histórico
// ---------------------------------------------------------------------
function formatarValor(valor, tipo) {
  if (valor === null || valor === undefined || valor === '' || (Array.isArray(valor) && !valor.length)) return null
  switch (tipo) {
    case 'moeda':
      return moeda(valor)
    case 'peso':
      return pesoKg(valor)
    case 'percentual':
      return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(Number(valor))}%`
    case 'data':
      return formatarData(valor)
    case 'datahora':
      return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(valor))
    case 'booleano':
      return valor === true || valor === 'true' ? 'Sim' : 'Não'
    case 'lista':
      return Array.isArray(valor) ? valor.join(', ') : String(valor)
    default:
      return String(valor)
  }
}

function tituloDoEvento(item) {
  switch (item.evento) {
    case 'carga_criada':
      return 'Carga criada'
    case 'carga_movida':
      return `Enviada para ${nomeDoModulo(item.para)}`
    case 'carga_devolvida':
      return `Devolvida para ${nomeDoModulo(item.para)}`
    default: {
      // Primeiro preenchimento da área (nada antes) x alteração.
      const primeira = item.mudancas?.every((mudanca) => formatarValor(mudanca.antes, mudanca.tipo) === null)
      // "Contratação" é feminino; "Comercial" e "GR" (Gerenciamento de Risco), masculinos.
      const feminino = item.modulo === 'contratacao'
      const nome = item.modulo === 'gr' ? 'GR' : nomeDoModulo(item.modulo)
      return `${nome} ${primeira ? (feminino ? 'preenchida' : 'preenchido') : feminino ? 'atualizada' : 'atualizado'}`
    }
  }
}

function moduloDoEvento(item) {
  if (item.evento === 'carga_movida' || item.evento === 'carga_devolvida') return item.para
  return item.modulo
}

const horaCurta = (data) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(data)

function rotuloDoDia(data) {
  const hoje = new Date()
  const ontem = new Date()
  ontem.setDate(hoje.getDate() - 1)
  if (data.toDateString() === hoje.toDateString()) return 'Hoje'
  if (data.toDateString() === ontem.toDateString()) return 'Ontem'
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: data.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' }).format(data)
}

function agruparPorDia(itens) {
  const grupos = []
  for (const item of itens) {
    const data = new Date(item.quando)
    const rotulo = rotuloDoDia(data)
    if (grupos.at(-1)?.rotulo !== rotulo) grupos.push({ rotulo, itens: [] })
    grupos.at(-1).itens.push({ ...item, data })
  }
  return grupos
}

function Mudanca({ mudanca }) {
  const antes = formatarValor(mudanca.antes, mudanca.tipo)
  const depois = formatarValor(mudanca.depois, mudanca.tipo)
  return (
    <li className="grid gap-0.5 text-xs">
      <span className="text-rtc-mist">{mudanca.rotulo}</span>
      <span className="flex flex-wrap items-baseline gap-x-1.5 text-white">
        {antes !== null && (
          <>
            <span className="text-rtc-mist/80 line-through decoration-rtc-mist/50">{antes}</span>
            <span aria-label="mudou para" className="text-rtc-mist/70">→</span>
          </>
        )}
        <span className="font-semibold">{depois ?? <span className="font-normal italic text-rtc-mist/70">apagado</span>}</span>
      </span>
    </li>
  )
}

function ItemHistorico({ item }) {
  const modulo = moduloDoEvento(item)
  return (
    <li className="relative pl-7" style={corDoModulo(modulo || 'comercial')}>
      <span aria-hidden="true" className="absolute left-[5px] top-1.5 size-3 rounded-full ring-4 ring-[var(--superficie)]" style={{ background: 'var(--cor)' }} />
      <div className={`rounded-2xl border p-3 ${item.novo ? 'border-sky-300/50 bg-sky-300/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-white">{tituloDoEvento(item)}</p>
          <time dateTime={item.quando} title={item.data.toLocaleString('pt-BR')} className="shrink-0 text-xs tabular-nums text-rtc-mist">
            {horaCurta(item.data)}
          </time>
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-rtc-mist">
          {item.meu ? 'Por você' : `Por ${item.autor}`}
          {item.novo && <span className="rounded-full bg-sky-300 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-slate-950">Novo</span>}
        </p>
        {item.motivo && <p className="mt-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-white">Motivo: {item.motivo}</p>}
        {item.mudancas?.length > 0 && <ul className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">{item.mudancas.map((mudanca) => <Mudanca key={mudanca.campo} mudanca={mudanca} />)}</ul>}
      </div>
    </li>
  )
}

// ---------------------------------------------------------------------
// Painel ao lado do modal. Entra e sai com fade e um leve deslize.
// "animar" = false quando o modal só foi redesenhado (a carga mudou) com o painel já aberto.
// ---------------------------------------------------------------------
export function PainelHistorico({ aberto, animar, historico, onFechar, onAnimado }) {
  // fechado -> entrando -> aberto -> saindo -> fechado. As animações são @keyframes do index.css.
  const [fase, setFase] = useState(() => (aberto ? (animar ? 'entrando' : 'aberto') : 'fechado'))
  // Ajuste durante a renderização: abrir ou fechar troca a fase no mesmo quadro do clique.
  if (aberto && (fase === 'fechado' || fase === 'saindo')) setFase('entrando')
  if (!aberto && (fase === 'aberto' || fase === 'entrando')) setFase('saindo')

  useEffect(() => {
    if (fase !== 'entrando' && fase !== 'saindo') return undefined
    // Sem animações (modo leve ou preferência do sistema): troca de fase na hora.
    const semAnimacao = document.documentElement.classList.contains('sem-animacoes') || matchMedia('(prefers-reduced-motion: reduce)').matches
    const tempo = setTimeout(() => {
      if (fase === 'entrando') {
        setFase('aberto')
        onAnimado?.()
      } else {
        setFase('fechado')
      }
    }, semAnimacao ? 0 : DURACAO_MS)
    return () => clearTimeout(tempo)
  }, [fase, onAnimado])

  const fechar = useCallback(() => onFechar(), [onFechar])
  useEffect(() => {
    if (!aberto) return undefined
    const tecla = (event) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      fechar()
    }
    document.addEventListener('keydown', tecla, true)
    return () => document.removeEventListener('keydown', tecla, true)
  }, [aberto, fechar])

  if (fase === 'fechado') return null
  const { itens, erro } = historico
  const grupos = itens ? agruparPorDia(itens) : []

  return (
    <div className={`historico-trilho historico-${fase}`}>
      <aside
        aria-label="Histórico da carga"
        className="historico-painel cartao-forte flex flex-col overflow-hidden rounded-3xl border border-white/15 text-white shadow-2xl shadow-black/50"
      >
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="text-base font-bold">Histórico</h3>
            <p className="mt-0.5 text-xs text-rtc-mist">O que aconteceu com esta carga, do mais novo ao mais antigo.</p>
          </div>
          <button type="button" onClick={fechar} aria-label="Fechar histórico" className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-lg leading-none text-rtc-mist transition hover:bg-white/20 hover:text-white">×</button>
        </header>
        <div className="scrollbar-fino flex-1 overflow-y-auto px-4 py-4">
          {erro && <p role="alert" className="rounded-lg bg-rose-950/50 px-3 py-2 text-sm text-rose-200">{erro}</p>}
          {!erro && !itens && <p className="px-1 text-sm text-rtc-mist">Carregando...</p>}
          {itens && !itens.length && <p className="px-1 py-8 text-center text-sm text-rtc-mist">Nenhum registro ainda.</p>}
          {grupos.map((grupo) => (
            <section key={grupo.rotulo} className="mb-5 last:mb-0">
              <h4 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-rtc-mist/80">{grupo.rotulo}</h4>
              <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[10.5px] before:top-2 before:w-px before:bg-white/15">
                {grupo.itens.map((item) => <ItemHistorico key={item.id} item={item} />)}
              </ol>
            </section>
          ))}
        </div>
      </aside>
    </div>
  )
}
