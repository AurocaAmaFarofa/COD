import Caminhao from '../Caminhao.jsx'
import { descreverComposicao, montarComposicao } from '../../utils/caminhao.js'

// Cartão "Pré-visualização do caminhão" do cadastro: o desenho muda enquanto o formulário é preenchido.
export default function PreviaCaminhao({ veiculo }) {
  const { tipo_carroceria: tipo, carroceria_truck: carroceriaTruck, eixos, eixos_cavalo: eixosCavalo, carretas, placa_cavalo: placa } = veiculo
  const comp = montarComposicao({ tipo, carroceriaTruck, eixos, eixosCavalo, carretas })
  const placas = [
    placa && { rotulo: 'Cavalo', valor: placa },
    ...carretas.map((carreta, indice) => carreta.placa && { rotulo: carreta.tipo === 'dolly' ? 'Dolly' : `Carreta ${carretas.slice(0, indice + 1).filter((item) => item.tipo !== 'dolly').length}`, valor: carreta.placa }),
  ].filter(Boolean)

  return (
    <section className="cartao overflow-hidden rounded-2xl" aria-label="Pré-visualização do caminhão">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5 text-sky-300">
            <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
            <circle cx="7" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
          </svg>
          Pré-visualização do caminhão
        </h2>
        {tipo && (
          <span className="etiqueta-modulo rounded-full px-3 py-1 text-xs font-semibold" style={{ '--cor': 'var(--color-sky-300)' }}>
            {tipo}{carroceriaTruck ? ` ${carroceriaTruck}` : ''} · {comp.totalEixos} eixos
          </span>
        )}
      </header>

      {/* Piso: um degradê simples (sem desfoque) para o caminhão não flutuar. */}
      <div className="palco-caminhao relative mt-2 px-4 pb-4 pt-6 sm:px-8">
        <div className={tipo ? '' : 'opacity-30 grayscale'}>
          {/* key: refaz a animação de chegada a cada troca de tipo ou de carretas. */}
          <Caminhao key={`${comp.tipo}-${comp.quantidade}`} espelhado tipo={tipo} carroceriaTruck={carroceriaTruck} eixos={eixos} eixosCavalo={eixosCavalo} carretas={carretas} className="mx-auto h-auto max-h-56 w-full" />
        </div>
        {!tipo && (
          <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm font-medium text-slate-300">
            Escolha o tipo de carroceria para ver o caminhão.
          </p>
        )}
      </div>

      {tipo && (
        <footer className="flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-3 text-xs">
          <span className="text-slate-400">{descreverComposicao(comp)}</span>
          {placas.map(({ rotulo, valor }) => (
            <span key={rotulo} className="rounded-md border border-white/15 px-2 py-0.5 font-semibold tabular-nums text-white">
              <span className="font-normal text-slate-400">{rotulo}</span> {valor}
            </span>
          ))}
        </footer>
      )}
    </section>
  )
}
