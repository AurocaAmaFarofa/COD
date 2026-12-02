import { Texto } from './base.jsx'
import { caixa, divisoes, verticais } from './geometria.js'

// Uma carroceria por estilo, com a estrutura que a diferencia na estrada:
//   baú: chapa com colunas rebitadas · frigorífico: painel liso e aparelho de frio
//   sider: lona com cintas e catracas · contêiner: chapa corrugada e cantoneiras
//   graneleiro: guardas com fueiros e lona enrolada · grade baixa: guarda baixa e fueiros altos
//   caçamba: caixa de aço com nervuras e pistão · tanque: cilindro com passarela e escada
//   prancha: piso baixo com pescoço e rampas · indefinida: só o contorno (cadastro sem carroceria)
// corpo = { estilo, x0, x1, base, topo, area } em cm (y = -altura).

// Marca RTC pintada na lateral.
function Logo({ corpo }) {
  const { x0, x1, base, topo } = corpo
  const tamanho = Math.min(110, (topo - base) * 0.4)
  const meio = (x0 + x1) / 2
  const centro = (base + topo) / 2
  return (
    <g>
      <Texto x={meio} y={-(centro - tamanho * 0.36)} textAnchor="middle" fontSize={tamanho} fontWeight="900" letterSpacing={tamanho * 0.08} className="cm-pintura">RTC</Texto>
      <rect {...caixa(meio - tamanho * 1.15, meio + tamanho * 1.15, centro - tamanho * 0.62, centro - tamanho * 0.55)} className="cm-pintura" />
    </g>
  )
}

// Faixa azul, luzes laterais âmbar e lanterna na traseira da carroceria.
function Acabamento({ corpo, detalhado, altura = 36 }) {
  const { x0, x1, base } = corpo
  return (
    <g>
      <path d={`M${x0 + 14} ${-(base + altura)}H${x1 - 12}`} className="cm-faixa-azul" />
      {detalhado && divisoes(x0, x1, 300).map((x) => <rect key={x} {...caixa(x - 6, x + 6, base + 6, base + 13)} rx="2" className="cm-luz-ambar" />)}
      {detalhado && <rect {...caixa(x0 + 2, x0 + 10, base + 40, base + 64)} rx="2" className="cm-lanterna" />}
    </g>
  )
}

function Reflexo({ corpo, ids }) {
  return <rect {...caixa(corpo.x0, corpo.x1, corpo.base, corpo.topo)} fill={`url(#${ids.reflexo})`} />
}

function Bau({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const colunas = divisoes(x0, x1, 115)
  return (
    <g>
      <rect {...caixa(x0, x1, base, topo)} rx="4" fill={`url(#${ids.carroceria})`} className="cm-contorno" />
      <path d={verticais(colunas, base + 22, topo - 12)} className="cm-coluna" />
      <path d={verticais(colunas.map((x) => x + 3), base + 22, topo - 12)} className="cm-junta-luz" />
      {detalhado && <path d={`M${x0 + 16} ${-(topo - 22)}H${x1 - 14}M${x0 + 16} ${-(base + 30)}H${x1 - 14}`} className="cm-rebite" />}
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
      <rect {...caixa(x0, x1, topo - 12, topo)} rx="3" fill={`url(#${ids.metal})`} />
      <rect {...caixa(x0, x1, base, base + 22)} className="cm-trilho" />
      <rect {...caixa(x0, x0 + 12, base, topo)} fill={`url(#${ids.metalH})`} />
      <rect {...caixa(x1 - 10, x1, base, topo)} fill={`url(#${ids.metalH})`} />
      {detalhado && [0.18, 0.5, 0.82].map((p) => <rect key={p} {...caixa(x0, x0 + 16, base + (topo - base) * p - 5, base + (topo - base) * p + 5)} rx="2" className="cm-chassi" />)}
    </g>
  )
}

function Frigorifico({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  return (
    <g>
      {/* Aparelho de frio na frente, acima da cabine. */}
      <rect {...caixa(x1 - 6, x1 + 26, topo - 165, topo - 22)} rx="8" fill={`url(#${ids.metal})`} className="cm-contorno" />
      {detalhado && <path d={[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `M${x1 + 4} ${-(topo - 40 - k * 14)}h18`).join('')} className="cm-grelha" />}
      <rect {...caixa(x0, x1, base, topo)} rx="14" fill={`url(#${ids.frigo})`} className="cm-contorno" />
      <rect {...caixa(x0 + 9, x1 - 9, base + 9, topo - 9)} rx="9" className="cm-junta" />
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
      <rect {...caixa(x0 + 6, x1 - 6, base, base + 14)} rx="5" className="cm-trilho" />
    </g>
  )
}

function Sider({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const cintas = divisoes(x0 + 12, x1 - 10, 66)
  return (
    <g>
      <rect {...caixa(x0, x1, base, topo)} rx="3" fill={`url(#${ids.carroceria})`} className="cm-contorno" />
      {detalhado && <rect {...caixa(x0 + 12, x1 - 10, base + 22, topo - 14)} fill={`url(#${ids.lona})`} />}
      <path d={verticais(cintas, base + 26, topo - 14)} className="cm-cinta-lona" />
      {detalhado && cintas.map((x) => <rect key={x} {...caixa(x - 4, x + 4, base + 24, base + 46)} rx="1.5" className="cm-trava" />)}
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
      <rect {...caixa(x0, x1, topo - 14, topo)} rx="3" fill={`url(#${ids.metal})`} />
      <rect {...caixa(x0, x1, base, base + 22)} className="cm-trilho" />
      <rect {...caixa(x0, x0 + 12, base, topo)} fill={`url(#${ids.metalH})`} />
      <rect {...caixa(x1 - 10, x1, base, topo)} fill={`url(#${ids.metalH})`} />
    </g>
  )
}

function Conteiner({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const c0 = x0 + 8
  const c1 = x1 - 8
  return (
    <g>
      <rect {...caixa(c0, c1, base + 2, topo)} fill={`url(#${ids.carroceria})`} className="cm-contorno" />
      {detalhado && <rect {...caixa(c0 + 18, c1 - 18, base + 18, topo - 16)} fill={`url(#${ids.corrugado})`} />}
      <rect {...caixa(c0, c1, topo - 16, topo)} className="cm-perfil" />
      <rect {...caixa(c0, c1, base + 2, base + 18)} className="cm-perfil" />
      <rect {...caixa(c0, c0 + 18, base + 2, topo)} className="cm-perfil" />
      <rect {...caixa(c1 - 18, c1, base + 2, topo)} className="cm-perfil" />
      {[c0, c1 - 18].map((x) => (
        <g key={x}>
          <rect {...caixa(x, x + 18, topo - 16, topo)} className="cm-chassi" />
          <rect {...caixa(x, x + 18, base + 2, base + 18)} className="cm-chassi" />
        </g>
      ))}
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
    </g>
  )
}

function Graneleiro({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const fueiros = divisoes(x0, x1 - 14, 125)
  const altura = topo - base
  return (
    <g>
      <rect {...caixa(x0, x1, base, topo)} rx="2" fill={`url(#${ids.carroceria})`} className="cm-contorno" />
      <path d={`M${x0 + 4} ${-(base + altura / 3)}H${x1 - 4}M${x0 + 4} ${-(base + (altura * 2) / 3)}H${x1 - 4}`} className="cm-junta" />
      <path d={`M${x0 + 4} ${-(base + altura / 3 - 2)}H${x1 - 4}M${x0 + 4} ${-(base + (altura * 2) / 3 - 2)}H${x1 - 4}`} className="cm-junta-luz" />
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
      {/* Lona enrolada no topo e cabeceira mais alta na frente. */}
      <rect {...caixa(x0, x1 - 14, topo, topo + 10)} rx="5" className="cm-plastico" />
      <rect {...caixa(x1 - 14, x1, base, topo + 34)} rx="2" fill={`url(#${ids.metalH})`} className="cm-contorno" />
      <rect {...caixa(x0, x1, topo - 8, topo)} fill={`url(#${ids.metal})`} />
      <rect {...caixa(x0, x1, base, base + 18)} className="cm-trilho" />
      {fueiros.map((x) => <rect key={x} {...caixa(x - 6, x + 6, base, topo + 6)} rx="2" className="cm-fueiro" />)}
      {detalhado && divisoes(x0, x1 - 14, 125 / 2).filter((_, i) => i % 2 === 0).map((x) => <rect key={x} {...caixa(x - 9, x + 9, base + 22, base + 30)} rx="2" className="cm-chassi" />)}
    </g>
  )
}

function GradeBaixa({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const fueiros = divisoes(x0, x1 - 14, 125)
  return (
    <g>
      {fueiros.map((x) => <rect key={x} {...caixa(x - 5, x + 5, base, topo + 85)} rx="2" className="cm-fueiro" />)}
      {/* Cabeceira (protetor de carga) na frente. */}
      <rect {...caixa(x1 - 16, x1, base, topo + 160)} rx="3" fill={`url(#${ids.metalH})`} className="cm-contorno" />
      {detalhado && <path d={[1, 2, 3, 4].map((k) => `M${x1 - 16} ${-(topo + k * 32)}h16`).join('')} className="cm-grelha" />}
      <rect {...caixa(x0, x1 - 16, base, topo)} rx="2" fill={`url(#${ids.carroceria})`} className="cm-contorno" />
      <path d={`M${x0 + 4} ${-(base + (topo - base) / 2)}H${x1 - 20}`} className="cm-junta" />
      <rect {...caixa(x0, x1 - 16, topo - 7, topo)} fill={`url(#${ids.metal})`} />
      <rect {...caixa(x0, x1 - 16, base, base + 16)} className="cm-trilho" />
      {fueiros.map((x) => <rect key={`f${x}`} {...caixa(x - 5, x + 5, base, topo)} className="cm-fueiro" />)}
    </g>
  )
}

function Cacamba({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const nervuras = divisoes(x0 + 20, x1, 90)
  return (
    <g>
      {/* Pistão telescópico na frente da caçamba. */}
      <path d={`M${x1 + 12} ${-(base - 20)}L${x1 + 20} ${-(base + 70)}`} className="cm-pistao-base" />
      <path d={`M${x1 + 19} ${-(base + 60)}L${x1 + 26} ${-(topo - 30)}`} className="cm-pistao" />
      {/* Caixa de aço (cinza), com o fundo arredondado na traseira, onde fica a tampa basculante. */}
      <path d={`M${x0 + 60} ${-base}Q${x0 + 6} ${-base} ${x0 + 2} ${-(base + 55)}L${x0} ${-topo}H${x1}V${-base}Z`} fill={`url(#${ids.metal})`} className="cm-contorno" />
      {nervuras.map((x) => <rect key={x} {...caixa(x - 5, x + 5, base + 6, topo - 16)} rx="2" className="cm-nervura" />)}
      {detalhado && <Reflexo corpo={corpo} ids={ids} />}
      <rect {...caixa(x0, x1, topo - 18, topo)} rx="3" fill={`url(#${ids.metal})`} className="cm-contorno" />
      <rect {...caixa(x0 + 22, x1, base, base + 12)} className="cm-trilho" />
      <circle cx={x0 + 10} cy={-(topo - 30)} r="8" className="cm-chassi" />
      <circle cx={x0 + 24} cy={-(base - 6)} r="9" className="cm-chassi" />
    </g>
  )
}

function Tanque({ corpo, ids, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const t0 = x0 + 12
  const t1 = x1 - 12
  const altura = topo - base - 8
  const aneis = divisoes(t0 + 40, t1 - 40, 190)
  const meio = (x0 + x1) / 2
  return (
    <g>
      {/* Suportes e caixa de válvulas embaixo. */}
      {divisoes(t0, t1, 260).map((x) => <rect key={x} {...caixa(x - 14, x + 14, base - 4, base + 16)} className="cm-chassi" />)}
      <rect {...caixa(meio - 70, meio + 70, base - 50, base + 6)} rx="4" className="cm-chassi" />
      <rect {...caixa(t0, t1, base + 8, topo)} rx="55" ry={altura / 2} fill={`url(#${ids.tanque})`} className="cm-contorno" />
      <path d={aneis.map((x) => `M${x} ${-(base + 10)}V${-(topo - 2)}`).join('')} className="cm-anel" />
      <path d={`M${t0 + 50} ${-(topo - 24)}H${t1 - 50}`} className="cm-brilho" />
      {/* Passarela, guarda-corpo, bocas de visita e escada traseira. */}
      <rect {...caixa(x0 + 90, x1 - 90, topo, topo + 7)} className="cm-chassi" />
      {divisoes(x0 + 90, x1 - 90, 330).map((x) => <rect key={x} {...caixa(x - 24, x + 24, topo, topo + 15)} rx="4" fill={`url(#${ids.metal})`} className="cm-contorno" />)}
      {detalhado && (
        <path
          d={`${verticais([x0 + 92, ...divisoes(x0 + 90, x1 - 90, 110), x1 - 92], topo + 7, topo + 46)}M${x0 + 92} ${-(topo + 46)}H${x1 - 92}`}
          className="cm-corrimao"
        />
      )}
      <path d={`${verticais([x0 + 18, x0 + 38], base - 10, topo + 46)}${divisoes(base - 10, topo + 46, 26).map((h) => `M${x0 + 18} ${-h}H${x0 + 38}`).join('')}`} className="cm-escada" />
    </g>
  )
}

function Prancha({ corpo, detalhado }) {
  const { x0, x1, base, topo } = corpo
  const pescoco = x1 - 300
  return (
    <g>
      {/* Rampas traseiras levantadas. */}
      <path d={`M${x0 + 4} ${-topo}H${x0 + 38}V${-(topo + 135)}L${x0 + 4} ${-(topo + 115)}Z`} className="cm-chassi" />
      {detalhado && <path d={`M${x0 + 12} ${-(topo + 10)}V${-(topo + 112)}M${x0 + 30} ${-(topo + 10)}V${-(topo + 125)}`} className="cm-junta-luz" />}
      <path
        d={`M${x0} ${-base}H${pescoco}L${pescoco + 50} -125H${x1}V-155H${pescoco + 60}L${pescoco + 10} ${-topo}H${x0}Z`}
        className="cm-deck cm-contorno"
      />
      <path d={`M${x0} ${-topo}H${pescoco + 10}L${pescoco + 60} -155H${x1}`} className="cm-brilho-suave" />
      {detalhado && <path d={verticais(divisoes(x0, pescoco, 60), base + 3, topo - 2)} className="cm-junta-luz" />}
    </g>
  )
}

function Indefinida({ corpo }) {
  const { x0, x1, base, topo } = corpo
  return (
    <g>
      <rect {...caixa(x0, x1, base, topo)} rx="6" className="cm-tracejado" />
      <Texto x={(x0 + x1) / 2} y={-((base + topo) / 2 - 12)} textAnchor="middle" fontSize="40" fontWeight="700" className="cm-texto-suave">
        Carroceria não informada
      </Texto>
    </g>
  )
}

const DESENHOS = { bau: Bau, frigorifico: Frigorifico, sider: Sider, conteiner: Conteiner, graneleiro: Graneleiro, gradeBaixa: GradeBaixa, cacamba: Cacamba, tanque: Tanque, prancha: Prancha, indefinida: Indefinida }
const SEM_LOGO = new Set(['gradeBaixa', 'prancha', 'indefinida'])
const SEM_FAIXA = new Set(['prancha', 'indefinida', 'tanque'])

// carga: desenha um volume em cima do piso (grade baixa e prancha) onde os dados da carga aparecem.
export default function Carroceria({ corpo, ids, detalhado, logo, carga }) {
  const Desenho = DESENHOS[corpo.estilo] ?? Bau
  const { area } = corpo
  return (
    <g>
      {carga && (
        <g>
          <rect {...caixa(area.x - 10, area.x + area.largura + 10, corpo.topo, area.alto + 6)} rx="8" className="cm-carga" />
          <path d={verticais(divisoes(area.x - 10, area.x + area.largura + 10, 150), corpo.topo, area.alto + 6)} className="cm-amarra" />
        </g>
      )}
      <Desenho corpo={corpo} ids={ids} detalhado={detalhado} />
      {!SEM_FAIXA.has(corpo.estilo) && <Acabamento corpo={corpo} detalhado={detalhado} altura={corpo.estilo === 'gradeBaixa' ? 28 : 36} />}
      {logo && !SEM_LOGO.has(corpo.estilo) && <Logo corpo={corpo} />}
    </g>
  )
}
