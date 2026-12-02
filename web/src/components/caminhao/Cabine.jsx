import { CABINE, RODA } from '../../utils/layoutCaminhao.js'
import { Texto } from './base.jsx'
import { caixa } from './geometria.js'

// Cabine avançada (frente chata), como os cavalos e trucks brasileiros, virada para a direita.
// Medidas em cm a partir da frente (x = 0); a traseira fica em -235 e o 1º eixo em -140.
// A roda dianteira fica dentro de uma caixa de roda recortada na lataria, justa no pneu.

const R = -CABINE.comprimento
const E = CABINE.eixo
const ARCO = RODA + 10 // raio do recorte da caixa de roda

// Fundo escuro da caixa de roda: vai antes das rodas, para o pneu aparecer na frente dele.
export function FundoCaixaDeRoda() {
  return <path d={`M${E - ARCO + 2} ${-RODA}A${ARCO - 2} ${ARCO - 2} 0 0 1 ${E + ARCO - 2} ${-RODA}Z`} className="cm-caixa-roda" />
}

export default function Cabine({ cabine, ids, detalhado }) {
  const T = cabine.teto
  // Janela da porta: no cavalo (teto alto) sobra o leito em cima; no truck, a cabine é mais baixa.
  const jt = Math.min(300, T - 40)
  const jb = jt - 80
  // Linha do para-brisa (de lado): x em cada altura.
  const pb = (h) => -1 - ((h - 200) * 10) / (T - 228)
  // Lado do arco: ponto do recorte a 8 cm acima do eixo, atrás da roda.
  const atras = E - Math.sqrt(ARCO * ARCO - 64)

  const silhueta = [
    `M${R} -60V${-(T - 25)}Q${R} ${-T} ${R + 25} ${-T}`,
    `H-42Q-14 ${-T} -11 ${-(T - 28)}`,
    'L-1 -200L2 -192L3 -60Q3 -45 -10 -45',
    `H${E + ARCO - 4}L${E + ARCO} ${-RODA}`,
    `A${ARCO} ${ARCO} 0 0 0 ${atras} -60`,
    'Z',
  ].join('')

  return (
    <g>
      {/* Defletor de teto (só com carroceria alta) e defletor lateral preto atrás da cabine. */}
      {cabine.defletor && (
        <>
          <path d={`M${R + 6} ${-T + 2}V${-cabine.defletor}Q${R + 70} ${-cabine.defletor} -70 ${-T + 1}Z`} fill={`url(#${ids.cabine})`} className="cm-contorno" />
          <path d={`M${R + 12} ${-(cabine.defletor - 6)}Q${R + 66} ${-(cabine.defletor - 5)} -86 ${-T - 3}`} className="cm-brilho-suave" />
        </>
      )}
      <rect {...caixa(R - 8, R + 5, 110, (cabine.defletor ?? T) - 6)} rx="4" className="cm-plastico" />

      {/* Lataria com reflexo e o brilho do teto. */}
      <path d={silhueta} fill={`url(#${ids.cabine})`} className="cm-contorno" />
      {detalhado && <path d={silhueta} fill={`url(#${ids.reflexo})`} />}
      <path d={`M${R + 22} ${-(T - 6)}H-46`} className="cm-brilho" />

      {/* Para-brisa visto de lado, quebra-sol e luzes de teto. */}
      <path d={`M-13 ${-(T - 31)}L-3 -200H1L-8 ${-(T - 31)}Z`} fill={`url(#${ids.vidro})`} />
      <path d={`M-52 ${-(T - 26)}L-9 ${-(T - 28)}L-8 ${-(T - 37)}L-52 ${-(T - 35)}Z`} className="cm-chassi" />
      {detalhado && [-108, -88, -68, -48, -28].map((x) => <rect key={x} {...caixa(x - 5, x + 5, T, T + 5)} rx="2" className="cm-luz-ambar" />)}

      {/* Porta: contorno, janela grande com reflexo, maçaneta. */}
      <path d={`M-186 ${-(jt + 12)}H${pb(jt + 12) - 20}L-20 -122H-186Z`} className="cm-junta" />
      <path
        d={`M-168 ${-jb}V${-(jt - 8)}Q-168 ${-jt} -160 ${-jt}H${pb(jt) - 26}L${pb(jb) - 26} ${-jb}Z`}
        fill={`url(#${ids.vidro})`}
        className="cm-moldura"
      />
      {detalhado && <path d={`M-150 ${-(jb + 8)}L-112 ${-(jt - 6)}M-128 ${-(jb + 8)}L-96 ${-(jt - 18)}`} className="cm-reflexo" />}
      <rect {...caixa(-162, -136, jb - 28, jb - 21)} rx="3" fill={`url(#${ids.metal})`} />

      {/* Entrada de ar atrás da porta e portinhola do bagageiro (leito). */}
      <rect {...caixa(-218, -194, jt - 90, jt)} rx="5" className="cm-plastico" />
      {detalhado && <path d={[0, 1, 2, 3, 4, 5, 6].map((k) => `M-214 ${-(jt - 10 - k * 12)}H-198`).join('')} className="cm-grelha" />}
      {detalhado && <rect {...caixa(-229, -194, 128, 180)} rx="4" className="cm-junta" />}

      {/* Vinco na altura do para-brisa e faixa azul da RTC. */}
      <path d={`M${R + 6} -200H-4`} className="cm-junta" />
      <path d={`M${R + 6} -198H-4`} className="cm-junta-luz" />
      <path d={`M${R + 6} -130H-2`} className="cm-faixa-azul" />
      {detalhado && (
        <Texto x={-100} y={-150} textAnchor="middle" fontSize="34" fontWeight="900" letterSpacing="3" className="cm-pintura">RTC</Texto>
      )}

      {/* Farol na quina, seta e para-choque plástico com farol de neblina. */}
      <rect {...caixa(-17, 3, 112, 140)} rx="7" className="cm-chassi" />
      <rect {...caixa(-14, 1, 116, 136)} rx="5" fill={`url(#${ids.farol})`} />
      <rect {...caixa(-42, -26, 143, 151)} rx="3" className="cm-luz-ambar" />
      <path d="M-36 -98H4Q9 -98 9 -92V-48Q9 -40 1 -40H-36Z" className="cm-plastico" />
      <path d="M-32 -94H4" className="cm-brilho-suave" />
      {detalhado && <circle cx="-4" cy="-62" r="6" fill={`url(#${ids.farol})`} />}

      {/* Degraus atrás da roda dianteira. */}
      <rect {...caixa(-230, -205, 84, 90)} rx="2" fill={`url(#${ids.metal})`} />
      <rect {...caixa(-230, -205, 106, 112)} rx="2" fill={`url(#${ids.metal})`} />

      {/* Para-lama plástico contornando a caixa de roda. */}
      <path d={`M${E + ARCO + 1} -60A${ARCO + 2} ${ARCO + 2} 0 0 0 ${atras - 2} -62`} className="cm-paralama" />

      {/* Retrovisor no braço, à frente da porta (passa da frente da cabine, como no real). */}
      <path d={`M-24 ${-(jt - 22)}L12 ${-(jt - 30)}`} className="cm-espelho" />
      <rect {...caixa(8, 22, jt - 92, jt + 6)} rx="5" className="cm-chassi" />
      {detalhado && <rect {...caixa(11, 18, jt - 86, jt)} rx="3" fill={`url(#${ids.vidro})`} />}
      <rect {...caixa(6, 20, jb - 22, jb + 4)} rx="4" className="cm-chassi" />
    </g>
  )
}
