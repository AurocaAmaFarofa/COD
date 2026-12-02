import { useContext } from 'react'
import { RODA } from '../../utils/layoutCaminhao.js'
import { Espelho } from './geometria.js'

// Componentes comuns do desenho do caminhão: texto que resiste ao espelho e os degradês.

// Texto que continua legível com o desenho espelhado.
export function Texto({ x, children, ...props }) {
  const espelhado = useContext(Espelho)
  return (
    <text x={x} transform={espelhado ? `translate(${2 * x} 0) scale(-1 1)` : undefined} {...props}>
      {children}
    </text>
  )
}

const paradas = (lista) => lista.map(([offset, classe, opacidade]) => <stop key={offset} offset={offset} className={classe} stopOpacity={opacidade} />)

// Degradês, texturas e a roda (desenhada uma vez e repetida com <use>).
export function Definicoes({ ids, detalhado }) {
  const porcas = []
  if (detalhado) {
    for (let i = 0; i < 10; i += 1) {
      const angulo = (i * Math.PI) / 5
      porcas.push(<circle key={i} cx={Math.cos(angulo) * 13} cy={Math.sin(angulo) * 13} r="2.1" className="cm-porca" />)
    }
  }
  return (
    <defs>
      <linearGradient id={ids.cabine} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-pintura-1'], ['50%', 'cm-s-pintura-2'], ['85%', 'cm-s-pintura-3'], ['100%', 'cm-s-pintura-4']])}
      </linearGradient>
      {/* Reflexo diagonal: duas faixas claras atravessando a lataria. */}
      <linearGradient id={ids.reflexo} x1="0" x2="1" y1="0" y2="0.35">
        {paradas([['0%', 'cm-s-reflexo', 0], ['28%', 'cm-s-reflexo', 0.5], ['34%', 'cm-s-reflexo', 0], ['62%', 'cm-s-reflexo', 0], ['66%', 'cm-s-reflexo', 0.28], ['70%', 'cm-s-reflexo', 0]])}
      </linearGradient>
      <linearGradient id={ids.carroceria} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-carroceria-1'], ['70%', 'cm-s-carroceria-2'], ['100%', 'cm-s-carroceria-3']])}
      </linearGradient>
      {/* Painel do frigorífico: liso, com a curva de luz mais suave. */}
      <linearGradient id={ids.frigo} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-pintura-1'], ['55%', 'cm-s-pintura-1'], ['100%', 'cm-s-pintura-3']])}
      </linearGradient>
      <linearGradient id={ids.vidro} x1="0" x2="0.6" y1="0" y2="1">
        {paradas([['0%', 'cm-s-vidro-1'], ['45%', 'cm-s-vidro-2'], ['100%', 'cm-s-vidro-3']])}
      </linearGradient>
      <linearGradient id={ids.metal} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-metal-claro'], ['50%', 'cm-s-metal'], ['100%', 'cm-s-metal-escuro']])}
      </linearGradient>
      <linearGradient id={ids.metalH} x1="0" x2="1" y1="0" y2="0">
        {paradas([['0%', 'cm-s-metal-escuro'], ['45%', 'cm-s-metal-claro'], ['100%', 'cm-s-metal']])}
      </linearGradient>
      {/* Tanque de aço inox: brilho forte em cima e reflexo do chão embaixo. */}
      <linearGradient id={ids.tanque} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-metal'], ['18%', 'cm-s-metal-claro'], ['45%', 'cm-s-metal'], ['78%', 'cm-s-metal-escuro'], ['92%', 'cm-s-metal'], ['100%', 'cm-s-metal-escuro']])}
      </linearGradient>
      <radialGradient id={ids.pneu}>
        {paradas([['0%', 'cm-s-pneu-1'], ['72%', 'cm-s-pneu-2'], ['90%', 'cm-s-pneu-1'], ['100%', 'cm-s-pneu-0']])}
      </radialGradient>
      <radialGradient id={ids.cromo} cx="0.4" cy="0.35">
        {paradas([['0%', 'cm-s-metal-claro'], ['60%', 'cm-s-metal'], ['100%', 'cm-s-metal-escuro']])}
      </radialGradient>
      <linearGradient id={ids.prato} x1="0" x2="1" y1="0" y2="1">
        {paradas([['0%', 'cm-s-metal-claro'], ['100%', 'cm-s-metal']])}
      </linearGradient>
      <radialGradient id={ids.cubo} cx="0.4" cy="0.35">
        {paradas([['0%', 'cm-s-metal-claro'], ['100%', 'cm-s-metal-escuro']])}
      </radialGradient>
      <linearGradient id={ids.farol} x1="0" x2="1" y1="0" y2="1">
        {paradas([['0%', 'cm-s-reflexo'], ['100%', 'cm-s-farol']])}
      </linearGradient>
      {/* Sombra que a carroceria faz no chassi, logo abaixo do piso. */}
      <linearGradient id={ids.oclusao} x1="0" x2="0" y1="0" y2="1">
        {paradas([['0%', 'cm-s-oclusao', 0.35], ['100%', 'cm-s-oclusao', 0]])}
      </linearGradient>
      <radialGradient id={ids.sombra}>
        {paradas([['0%', 'cm-s-sombra'], ['100%', 'cm-s-sombra', 0]])}
      </radialGradient>
      {/* Lona do sider: dobras verticais a cada 32 cm. */}
      <linearGradient id={`${ids.lona}g`} x1="0" x2="1" y1="0" y2="0">
        {paradas([['0%', 'cm-s-carroceria-3', 0.5], ['35%', 'cm-s-carroceria-1', 0], ['70%', 'cm-s-carroceria-2', 0.3], ['100%', 'cm-s-carroceria-3', 0.5]])}
      </linearGradient>
      <pattern id={ids.lona} width="32" height="10" patternUnits="userSpaceOnUse">
        <rect width="32" height="10" fill={`url(#${ids.lona}g)`} />
      </pattern>
      {/* Chapa corrugada do contêiner: uma nervura a cada 18 cm. */}
      <pattern id={ids.corrugado} width="18" height="10" patternUnits="userSpaceOnUse">
        <rect x="0" width="5" height="10" className="cm-nervura-luz" />
        <rect x="11" width="5" height="10" className="cm-nervura-sombra" />
      </pattern>
      {/* Roda com centro em (0, 0) e raio RODA: pneu, faixa do flanco, aro de aço, porcas e cubo. */}
      <g id={ids.roda}>
        <circle r={RODA} fill={`url(#${ids.pneu})`} />
        {detalhado && <circle r={RODA - 5} className="cm-banda" />}
        {detalhado && <path d={`M${-RODA + 9} -18A${RODA - 6} ${RODA - 6} 0 0 1 -12 ${-RODA + 8}`} className="cm-pneu-brilho" />}
        <circle r="31" className="cm-aro-sombra" />
        <circle r="29" fill={`url(#${ids.cromo})`} />
        <circle r="27" className="cm-aro-borda" />
        <circle r="20" fill={`url(#${ids.prato})`} />
        {porcas}
        <circle r="7" fill={`url(#${ids.cubo})`} />
      </g>
    </defs>
  )
}
