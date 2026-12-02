import { caixa, divisoes } from './geometria.js'

// Chassis, quinta roda, pé de apoio, dolly, para-lamas e para-choques. Medidas em cm (y = -altura).

// Quinta roda: base no chassi e a mesa inclinada em cima, onde apoia o pino-rei.
function QuintaRoda({ x, alto, ids }) {
  return (
    <g>
      <rect {...caixa(x - 46, x + 46, alto - 16, alto - 6)} className="cm-chassi" />
      <path d={`M${x - 62} ${-(alto - 6)}H${x + 62}L${x + 54} ${-alto}H${x - 54}Z`} fill={`url(#${ids.metal})`} className="cm-contorno" />
    </g>
  )
}

// Tanque de combustível de alumínio com cintas e tampa.
function Tanque({ x0, x1, ids, detalhado }) {
  return (
    <g>
      <rect {...caixa(x0, x1, 46, 106)} rx="26" fill={`url(#${ids.metal})`} className="cm-contorno" />
      <path d={`M${x0 + 14} -96H${x1 - 14}`} className="cm-brilho" />
      <path d={`M${x0 + 26} -46V-106M${x1 - 26} -46V-106`} className="cm-cinta" />
      {detalhado && <rect {...caixa(x1 - 52, x1 - 36, 105, 111)} rx="2" className="cm-chassi" />}
    </g>
  )
}

// Para-lama plano sobre um conjunto de eixos, com o lameiro atrás do último.
export function Paralama({ eixos, r }) {
  if (!eixos.length) return null
  const a = eixos[0] - r - 12
  const b = eixos[eixos.length - 1] + r + 12
  const alto = 2 * r + 12
  return (
    <g>
      <path d={`M${a} ${-(alto - 9)}Q${a} ${-alto} ${a + 14} ${-alto}H${b - 14}Q${b} ${-alto} ${b} ${-(alto - 9)}Z`} className="cm-plastico" />
      <rect {...caixa(a - 2, a + 5, 26, alto - 6)} rx="2" className="cm-plastico" />
    </g>
  )
}

// Para-choque traseiro (obrigatório) com as lanternas.
function ParaChoque({ x, alto }) {
  return (
    <g>
      <rect {...caixa(x + 18, x + 26, 52, alto)} className="cm-chassi" />
      <rect {...caixa(x + 2, x + 48, 40, 56)} rx="2" className="cm-chassi" />
      <rect {...caixa(x + 1, x + 12, alto - 18, alto - 2)} rx="2" className="cm-lanterna" />
    </g>
  )
}

// Para-choque lateral: duas barras entre o pé de apoio e as rodas.
function ProtecaoLateral({ de, ate }) {
  if (ate - de < 120) return null
  const postes = [de + 10, ...divisoes(de, ate, 180), ate - 10]
  return (
    <g>
      {postes.map((x) => <rect key={x} {...caixa(x - 3, x + 3, 50, 99)} className="cm-chassi" />)}
      <rect {...caixa(de, ate, 82, 90)} rx="3" className="cm-barra" />
      <rect {...caixa(de, ate, 54, 62)} rx="3" className="cm-barra" />
    </g>
  )
}

// Pé de apoio recolhido, com a caixa da manivela.
function PeDeApoio({ x, alto, ids }) {
  return (
    <g>
      <rect {...caixa(x - 6, x + 6, 40, alto)} fill={`url(#${ids.metalH})`} />
      <rect {...caixa(x - 16, x + 16, 30, 40)} rx="2" className="cm-chassi" />
      <rect {...caixa(x - 14, x + 14, alto - 34, alto - 6)} rx="3" className="cm-chassi" />
    </g>
  )
}

export function ChassiCavalo({ cavalo, ids, detalhado }) {
  const { traseiros, quintaRoda, fimChassi, tanque } = cavalo
  return (
    <g>
      <rect {...caixa(fimChassi, -60, 74, 102)} className="cm-chassi" />
      <QuintaRoda x={quintaRoda} alto={118} ids={ids} />
      {tanque && <Tanque {...tanque} ids={ids} detalhado={detalhado} />}
      <rect {...caixa(fimChassi, fimChassi + 10, 80, 96)} rx="2" className="cm-lanterna" />
      <Paralama eixos={traseiros} r={52} />
    </g>
  )
}

export function ChassiRigido({ rigido, corpo, ids, detalhado }) {
  return (
    <g>
      <rect {...caixa(rigido.fimChassi, -60, 80, 108)} className="cm-chassi" />
      {rigido.tanque && <Tanque {...rigido.tanque} ids={ids} detalhado={detalhado} />}
      <Paralama eixos={rigido.traseiros} r={52} />
      <ParaChoque x={corpo.x0} alto={corpo.base} />
    </g>
  )
}

// Segundo eixo direcional atrás da cabine (cavalo 8x4, bitruck): para-lama próprio.
export function ParalamaDirecional({ x }) {
  return <path d={`M${x - 64} -62A66 66 0 0 1 ${x + 64} -62`} className="cm-paralama" />
}

export function ChassiCarreta({ carreta, estilo, ids }) {
  const { x0, x1, base, pe, eixos, raio, quintaRoda, cauda, dolly, engateTraseiro } = carreta
  const prancha = estilo === 'prancha'
  const frenteDasRodas = eixos[eixos.length - 1] + raio + 22
  return (
    <g>
      {/* Longarina embaixo do piso (a prancha é o próprio chassi). */}
      {!prancha && <rect {...caixa(x0 + 4, x1 - 14, base - 26, base)} className="cm-chassi" />}

      {/* Bitrem/tritrem: rabo rebaixado com a quinta roda da carreta de trás. */}
      {quintaRoda != null && (
        <>
          <path d={`M${x0 + 70} ${-(base - 26)}L${x0 + 20} -104H${cauda}V-78H${x0 + 70}Z`} className="cm-chassi" />
          <QuintaRoda x={quintaRoda} alto={base - 5} ids={ids} />
          <ParaChoque x={cauda} alto={78} />
        </>
      )}
      {quintaRoda == null && <ParaChoque x={x0} alto={prancha ? base : base - 26} />}
      {engateTraseiro && <rect {...caixa(x0 - 16, x0 + 8, 64, 80)} rx="3" className="cm-chassi" />}

      <PeDeApoio x={pe} alto={prancha ? 125 : base - 26} ids={ids} />
      {!prancha && <ProtecaoLateral de={quintaRoda != null ? x0 + 40 : frenteDasRodas} ate={pe - 26} />}
      {!prancha && <Paralama eixos={eixos} r={raio} />}

      {/* Dolly: chassi curto, quinta roda sob o pino-rei e cambão até a carreta da frente. */}
      {dolly && (
        <>
          <path d={`M${dolly.frente} -86L${dolly.engate} -72`} className="cm-cambao" />
          <rect {...caixa(dolly.eixos[0] - 70, dolly.frente, 78, 104)} className="cm-chassi" />
          <QuintaRoda x={dolly.quintaRoda} alto={base - 5} ids={ids} />
          <Paralama eixos={dolly.eixos} r={52} />
        </>
      )}
    </g>
  )
}
