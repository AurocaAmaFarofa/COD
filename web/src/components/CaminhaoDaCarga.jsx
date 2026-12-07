import Caminhao from './Caminhao.jsx'
import { MODULOS } from '../config/modulos.js'
import { carroceriasDaCarga, formatarData, moeda, pesoDaCarga, pesoKg } from '../utils/formatadores.js'
import { mascaraPlaca } from '../utils/mascaras.js'
import { veiculoDaCarga } from '../utils/caminhao.js'

// Topo do modal da carga: o caminhão da carga com os dados principais escritos nele e,
// embaixo, em que etapa do fluxo (Comercial → Documental) ela está.
// O caminhão só aparece quando a carga tiver um veículo vinculado (motorista contratado com placas na
// Contratação): até lá, mostra "Caminhão a definir" em vez de desenhar um conjunto inventado.
export default function CaminhaoDaCarga({ carga, catalogos, cliente, destinatario }) {
  const veiculo = veiculoDaCarga(carga, catalogos.veiculos)
  const local = cliente?.locais.find((item) => item.id === carga.local_embarque_id)
  const etapa = MODULOS.findIndex((modulo) => modulo.id === carga.modulo_atual)

  // Dados escritos no caminhão, por prioridade: com pouco espaço na tela aparecem só os primeiros.
  const celulas = [
    { rotulo: 'Mercadoria', valor: carga.mercadoria_nome || '—', destaque: true },
    { rotulo: 'Peso', valor: pesoKg(pesoDaCarga(carga)) },
    { rotulo: 'Destino', valor: destinatario?.nome || '—' },
    { rotulo: 'Origem', valor: local?.descricao || '—' },
    { rotulo: 'Carga', valor: `#${carga.id}` },
    { rotulo: 'Tipo de carga', valor: carga.tipo_carga || '—' },
    { rotulo: 'Rota', valor: carga.rota || '—' },
  ]

  const numeros = [
    ['Frete bruto', moeda(carga.frete_bruto)],
    ['Frete motorista', moeda(carga.frete_motorista)],
    ['Embarque', formatarData(carga.dia_embarque)],
    ['Entrega até', formatarData(carga.data_limite_entrega)],
  ]

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-white/10" aria-label="Caminhão da carga">
      <div className="flex flex-wrap items-start justify-between gap-4 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Veículo</p>
          {veiculo ? (
            <p className="mt-1 truncate text-sm font-semibold text-white">
              {mascaraPlaca(veiculo.placa_cavalo)} · {veiculo.tipo_carroceria}{veiculo.carroceria_truck ? ` ${veiculo.carroceria_truck}` : ''} · {veiculo.eixos} eixos
              {veiculo.motorista && <span className="font-normal text-slate-400"> · {veiculo.motorista.nome}</span>}
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-300">
              <span className="font-semibold text-white">A definir</span>
              {carroceriasDaCarga(carga) ? ` · carroceria pedida: ${carroceriasDaCarga(carga)}` : ' · carroceria não informada'}
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {numeros.map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-[11px] text-slate-400">{rotulo}</dt>
              <dd className="text-sm font-bold tabular-nums text-white">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      {veiculo ? (
        <div className="palco-caminhao px-4 pb-2 pt-4 sm:px-10">
          <Caminhao
            tipo={veiculo.tipo_carroceria}
            carroceriaTruck={veiculo.carroceria_truck}
            eixos={veiculo.eixos}
            eixosCavalo={veiculo.eixos_cavalo}
            carretas={veiculo.carretas}
            celulas={celulas}
            alturaMaxima="15rem"
          />
        </div>
      ) : (
        <div className="px-4 pt-4 sm:px-5">
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-8 shrink-0 text-slate-400">
              <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
              <circle cx="7" cy="17" r="2" />
              <circle cx="17" cy="17" r="2" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-white">Caminhão a definir</p>
              <p className="text-xs text-slate-400">
                {carga.motorista_nome
                  ? `Motorista ${carga.motorista_nome} contratado sem placas.`
                  : 'O caminhão e o motorista são vinculados à carga na Contratação.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Estrada do fluxo: uma parada por módulo, a atual em destaque. */}
      <div className="border-t border-white/10 px-4 py-3 sm:px-5">
        <p className="mb-3 truncate text-xs text-slate-400">
          {local?.descricao || 'Embarque'} <span aria-hidden="true">→</span> {destinatario?.nome || 'Destino'}
        </p>
        <ol className="flex items-start">
          {MODULOS.map((modulo, indice) => {
            const atual = indice === etapa
            const passou = indice < etapa
            return (
              <li key={modulo.id} className="relative flex flex-1 flex-col items-center text-center" aria-current={atual ? 'step' : undefined}>
                {indice > 0 && (
                  <span aria-hidden="true" className={`absolute right-1/2 top-[7px] h-0.5 w-full ${passou || atual ? 'bg-sky-300' : 'bg-white/15'}`} />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-10 size-4 rounded-full border-2 ${atual ? 'border-sky-300 bg-sky-300 ring-4 ring-sky-300/25' : passou ? 'border-sky-300 bg-sky-300' : 'border-white/25 bg-slate-900'}`}
                />
                <span className={`mt-1.5 text-[11px] leading-tight ${atual ? 'font-bold text-white' : 'text-slate-400'}`}>{modulo.nome}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
