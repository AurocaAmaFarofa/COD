import { MODULOS } from '../config/modulos.js'
import { corDoModulo } from '../config/coresModulos.js'
import { formatarData, pesoDaCarga, pesoKg } from '../utils/formatadores.js'
import { SeloContratado } from './ContratacaoCarga.jsx'
import { SeloGr } from './GrCarga.jsx'

const nomeDoModulo = (id) => MODULOS.find((modulo) => modulo.id === id)?.nome ?? id
// Ordem do fluxo (como no quadro) e, dentro de cada módulo, o embarque mais próximo primeiro.
const ordemDoModulo = (id) => MODULOS.findIndex((modulo) => modulo.id === id)

const COLUNAS = 'md:grid-cols-[minmax(150px,1.1fr)_minmax(180px,1.6fr)_minmax(150px,1.2fr)_minmax(130px,1fr)_140px]'

// Visão em lista do Kanban: todas as cargas encontradas, cada uma com o módulo em que está.
export default function ListaCargas({ cargas, clientes, onOpen }) {
  const ordenadas = [...cargas].sort((a, b) =>
    ordemDoModulo(a.modulo_atual) - ordemDoModulo(b.modulo_atual) || String(a.dia_embarque).localeCompare(String(b.dia_embarque)))

  if (!ordenadas.length) {
    return (
      <p className="rounded-3xl border border-dashed border-white/15 px-4 py-16 text-center text-sm text-rtc-mist">
        Nenhuma carga encontrada com esses filtros.
      </p>
    )
  }

  return (
    <div className="cartao overflow-hidden rounded-3xl">
      <div className={`hidden gap-4 border-b border-white/10 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-rtc-mist/80 md:grid ${COLUNAS}`}>
        <span>Carga</span>
        <span>Cliente e trajeto</span>
        <span>Mercadoria</span>
        <span>Motorista</span>
        <span className="text-right">Embarque</span>
      </div>
      <ul className="divide-y divide-white/10">
        {ordenadas.map((carga) => {
          const cliente = clientes.find((item) => item.id === carga.cliente_id)
          const destinatario = clientes.find((item) => item.id === carga.destinatario_id)
          const local = cliente?.locais?.find((item) => item.id === carga.local_embarque_id)
          const trajeto = carga.rota || [local?.descricao, destinatario?.nome].filter(Boolean).join(' → ') || 'Sem rota'
          return (
            <li key={carga.id} style={corDoModulo(carga.modulo_atual)}>
              <button
                type="button"
                onClick={() => onOpen(carga.id)}
                className={`marca-modulo grid w-full gap-x-4 gap-y-1.5 px-5 py-3.5 text-left transition hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus-visible:outline-none md:items-center ${COLUNAS}`}
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-sm font-bold tracking-wide text-white">#{carga.id.toUpperCase()}</span>
                  <span className="etiqueta-modulo inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold">
                    <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: 'var(--cor)' }} />
                    {nomeDoModulo(carga.modulo_atual)}
                  </span>
                  {carga.modulo_atual === 'contratacao' && <SeloContratado contratado={carga.contratado} compacto />}
                  {carga.modulo_atual === 'gr' && <SeloGr status={carga.status_gr} compacto />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">{cliente?.nome ?? 'Cliente não encontrado'}</span>
                  <span className="block truncate text-xs text-rtc-mist/80">{trajeto}</span>
                </span>
                <span className="min-w-0 truncate text-xs text-rtc-mist md:text-sm">
                  {carga.mercadoria_nome || carga.tipo_carga} · {pesoKg(pesoDaCarga(carga))}
                </span>
                <span className="min-w-0 truncate text-xs md:text-sm">
                  {carga.motorista_nome ? (
                    <span className="text-white">{carga.motorista_nome}{carga.placa_veiculo ? <span className="text-rtc-mist"> · {carga.placa_veiculo}</span> : null}</span>
                  ) : (
                    <span className="italic text-rtc-mist/70">Motorista a definir</span>
                  )}
                </span>
                <span className="whitespace-nowrap text-xs tabular-nums text-rtc-mist md:text-right md:text-sm">{formatarData(carga.dia_embarque)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
