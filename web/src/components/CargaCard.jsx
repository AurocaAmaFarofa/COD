import { formatarData, pesoDaCarga, pesoKg } from '../utils/formatadores.js'
import { SeloContratado } from './ContratacaoCarga.jsx'
import { SeloGr } from './GrCarga.jsx'

// Cartão da carga. Pode ser arrastado só quando o usuário tem acesso ao módulo em que ela está.
export default function CargaCard({ carga, cliente, destinatario, podeArrastar, arrastando, onDragStart, onDragEnd, onClick }) {
  // Sem rota informada: mostra "local de embarque → destinatário".
  const local = cliente?.locais.find((item) => item.id === carga.local_embarque_id)
  const trajeto = carga.rota || [local?.descricao, destinatario?.nome].filter(Boolean).join(' → ') || 'Sem rota'
  return (
    <button
      type="button"
      draggable={podeArrastar}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      title={podeArrastar ? 'Arraste para outro módulo' : 'Carga fora do seu módulo: somente leitura'}
      className={`group w-full rounded-2xl bg-slate-950/50 p-4 text-left shadow-lg shadow-black/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
        arrastando ? 'scale-[0.98] opacity-40' : ''
      } ${podeArrastar ? '' : 'opacity-60'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="etiqueta-modulo rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wider">#{carga.id.toUpperCase()}</span>
        {podeArrastar && (
          <span aria-hidden="true" className="grid grid-cols-2 gap-0.5 opacity-40 transition group-hover:opacity-100">
            {Array.from({ length: 6 }, (_, indice) => (
              <span key={indice} className="size-1 rounded-full bg-white" />
            ))}
          </span>
        )}
      </div>
      {/* Na Contratação, o cartão mostra se o caminhão já foi contratado. */}
      {carga.modulo_atual === 'contratacao' && (
        <div className="mt-3">
          <SeloContratado contratado={carga.contratado} compacto />
        </div>
      )}
      {/* No GR, o cartão mostra o status da carga. */}
      {carga.modulo_atual === 'gr' && (
        <div className="mt-3">
          <SeloGr status={carga.status_gr} compacto />
        </div>
      )}
      <h3 className="mt-3 truncate text-sm font-bold text-white">{cliente?.nome ?? 'Cliente não encontrado'}</h3>
      <p className="mt-1 truncate text-xs text-rtc-mist/75">{trajeto}</p>
      {/* O motorista é escolhido na Contratação; até lá, aparece "A definir". */}
      <p className="mt-2 flex items-center gap-1.5 truncate text-xs">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0 text-rtc-mist/70">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
        <span className="text-rtc-mist/70">Motorista:</span>
        {carga.motorista_nome ? (
          <span className="truncate font-semibold text-white">{carga.motorista_nome}</span>
        ) : (
          <span className="italic text-rtc-mist/60">A definir</span>
        )}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-rtc-mist/70">
        <span className="truncate">{carga.mercadoria_nome || carga.tipo_carga} · {pesoKg(pesoDaCarga(carga))}</span>
        <span className="shrink-0">{formatarData(carga.criada_em)}</span>
      </div>
    </button>
  )
}
