import { useEffect, useRef, useState } from 'react'
import FilaCargasTV from '../components/FilaCargasTV.jsx'
import FundoAmbiente from '../components/FundoAmbiente.jsx'
import PainelMetricas from '../components/PainelMetricas.jsx'

// A cada 1 minuto o painel busca os dados de novo (RNF01) e troca de tela:
// indicadores (a tela de sempre) <-> fila com todas as cargas em andamento.
const INTERVALO_SEGUNDOS = 60

const TELAS = [
  { id: 'metricas', titulo: 'Painel de cargas' },
  { id: 'fila', titulo: 'Fila de cargas' },
]

export default function PainelTV({ cargas, cancelamentos, catalogos, onRefresh, loading }) {
  const [tela, setTela] = useState(0)
  const [restante, setRestante] = useState(INTERVALO_SEGUNDOS)
  // Guarda a função mais recente sem reiniciar o relógio quando ela muda.
  const atualizar = useRef(onRefresh)
  useEffect(() => {
    atualizar.current = onRefresh
  }, [onRefresh])

  useEffect(() => {
    // Contagem fora do setState: atualizar e trocar de tela acontecem uma vez só por minuto.
    let segundos = INTERVALO_SEGUNDOS
    const relogio = setInterval(() => {
      segundos -= 1
      if (segundos <= 0) {
        segundos = INTERVALO_SEGUNDOS
        atualizar.current()
        setTela((atual) => (atual + 1) % TELAS.length)
      }
      setRestante(segundos)
    }, 1000)
    return () => clearInterval(relogio)
  }, [])

  const atual = TELAS[tela]

  return (
    <main className="relative isolate min-h-screen overflow-hidden p-4 text-white sm:p-6 lg:p-8">
      <FundoAmbiente />
      <div className="vidro relative z-10 mx-auto min-h-[calc(100vh-4rem)] max-w-[1800px] rounded-[28px] p-5 shadow-2xl shadow-black/30 sm:p-8">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-200">RTC · Operações</p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{atual.titulo}</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Indicador de qual das duas telas está no ar. */}
            <div className="flex gap-1.5" aria-label={`Tela ${tela + 1} de ${TELAS.length}`}>
              {TELAS.map((item, indice) => (
                <span
                  key={item.id}
                  className={`h-2 rounded-full transition-all duration-500 ${indice === tela ? 'w-8 bg-sky-300' : 'w-2 bg-white/25'}`}
                />
              ))}
            </div>
            <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold tabular-nums text-rtc-mist">
              {loading ? 'Atualizando...' : `Atualiza e troca de tela em ${restante} s`}
            </span>
          </div>
        </header>
        <div key={atual.id} className="animate-[aparecer_600ms_ease-out]">
          {atual.id === 'metricas' ? (
            <PainelMetricas cargas={cargas} cancelamentos={cancelamentos} catalogos={catalogos} compacto />
          ) : (
            <FilaCargasTV cargas={cargas} catalogos={catalogos} />
          )}
        </div>
      </div>
    </main>
  )
}
