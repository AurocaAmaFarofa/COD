import { useEffect, useState } from 'react'
import { useClima } from '../hooks/useClima.js'
import ClimaIcon from './ClimaIcon.jsx'

// Ilha do header, sempre aberta: horário, data e clima. Para o nome do usuário continuar
// cabendo no header, a data só aparece a partir de 1280px e a cidade a partir de 1536px.
export default function IlhaDinamica() {
  const [agora, setAgora] = useState(() => new Date())
  const { clima } = useClima()

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(new Date()), 15000)
    return () => clearInterval(intervalo)
  }, [])

  const horario = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const data = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })

  return (
    <div
      role="status"
      aria-label={`${horario}, ${data}${clima ? `, ${clima.temperatura} graus` : ''}`}
      className="vidro flex h-12 min-w-0 items-center justify-center gap-3 overflow-hidden whitespace-nowrap rounded-full px-5 text-sm font-semibold text-white shadow-lg shadow-black/20"
    >
      <span className="tabular-nums tracking-wide">{horario}</span>
      <span className="hidden h-4 w-px bg-white/20 xl:block" aria-hidden="true" />
      <span className="hidden truncate capitalize text-rtc-mist xl:inline">{data}</span>
      <span className="h-4 w-px bg-white/20" aria-hidden="true" />
      {clima ? (
        <span className="flex items-center gap-2">
          <ClimaIcon categoria={clima.categoria} className="size-5 text-sky-200" />
          <span className="tabular-nums">{clima.temperatura}°C</span>
          {clima.cidade && <span className="hidden text-xs font-medium text-rtc-mist/70 2xl:inline">{clima.cidade}</span>}
        </span>
      ) : (
        <span className="text-xs font-medium text-rtc-mist/70">Clima indisponível</span>
      )}
    </div>
  )
}
