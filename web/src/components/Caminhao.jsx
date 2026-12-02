import { descreverComposicao, montarComposicao } from '../utils/caminhao.js'
import { CARGA_EM_CIMA, layoutCaminhao } from '../utils/layoutCaminhao.js'
import { Definicoes } from './caminhao/base.jsx'
import { Espelho, useIds } from './caminhao/geometria.js'
import Cabine, { FundoCaixaDeRoda } from './caminhao/Cabine.jsx'
import Carroceria from './caminhao/Carrocerias.jsx'
import { ChassiCarreta, ChassiCavalo, ChassiRigido, ParalamaDirecional } from './caminhao/Chassi.jsx'
import Rotulos from './caminhao/Rotulos.jsx'

// Caminhão 2D semi-realista em SVG, montado a partir do cadastro, em escala real (1 unidade = 1 cm).
//   utils/caminhao.js        cadastro -> composição (quantas carretas, eixos, dolly, carroceria)
//   utils/layoutCaminhao.js  composição -> posição de cada peça (só números)
//   components/caminhao/*    cada peça desenhada (cabine, chassis, carrocerias, rodas, rótulos)
// Volume só com degradês e formas (sem filtros nem desfoque); a roda é desenhada uma vez e repetida.
// No modo leve só a animação de chegada é desligada (index.css). Cores --cm-* do index.css.
//
//   celulas: dados da carga [{ rotulo, valor, destaque }], por prioridade. Aparecem por cima das
//            carrocerias, em HTML de tamanho fixo (legível em qualquer tela; mostra menos se faltar espaço).
//   alturaMaxima: altura máxima do desenho com células (ex.: '15rem').
//   espelhado: cabine à esquerda (os textos continuam legíveis).
//   compacto: miniatura para listas (sem detalhes finos nem animação).
export default function Caminhao({
  tipo,
  carroceriaTruck,
  eixos,
  eixosCavalo,
  carretas = [],
  celulas = [],
  compacto = false,
  espelhado = false,
  alturaMaxima,
  className = '',
  descricao,
}) {
  const ids = useIds()
  const detalhado = !compacto
  const comp = montarComposicao({ tipo, carroceriaTruck, eixos, eixosCavalo, carretas })
  const desenho = layoutCaminhao(comp)
  const { cabine, cavalo, rigido, corpos, rodas, viewBox } = desenho
  const comCelulas = detalhado && celulas.length > 0
  const texto = descricao ?? descreverComposicao(comp)
  const inicio = viewBox.x
  const fim = viewBox.x + viewBox.largura

  const svg = (
    <svg
      viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.largura} ${viewBox.altura}`}
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label={texto}
      className={`caminhao ${compacto ? '' : 'caminhao-entrada'} ${comCelulas ? 'h-full w-full' : className}`}
    >
      <Definicoes ids={ids} detalhado={detalhado} />
      <Espelho.Provider value={espelhado}>
        <g transform={espelhado ? `translate(${inicio + fim} 0) scale(-1 1)` : undefined}>
          {/* Sombra no chão: uma mancha larga e um contato escuro embaixo de cada pneu. */}
          <ellipse cx={(inicio + 10) / 2} cy="3" rx={(-inicio - 20) / 2} ry="16" fill={`url(#${ids.sombra})`} />
          {detalhado && rodas.map(({ x, r }) => <ellipse key={`contato${x}`} cx={x} cy="1" rx={r * 1.05} ry="6" className="cm-contato" />)}

          {desenho.carretas.map((carreta, i) => (
            <ChassiCarreta key={`chassi${i}`} carreta={carreta} estilo={comp.estilo} ids={ids} />
          ))}
          {cavalo && <ChassiCavalo cavalo={cavalo} ids={ids} detalhado={detalhado} />}
          {rigido && <ChassiRigido rigido={rigido} corpo={corpos[0]} ids={ids} detalhado={detalhado} />}
          {/* Sombra da carroceria no chassi, logo abaixo do piso. */}
          {detalhado && corpos.map((corpo) => <rect key={`oclusao${corpo.x0}`} x={corpo.x0} y={-corpo.base} width={corpo.x1 - corpo.x0} height="34" fill={`url(#${ids.oclusao})`} />)}
          <FundoCaixaDeRoda />

          {rodas.map(({ x, r }) => (
            <g key={`roda${x}`} transform={`translate(${x} ${-r})${r === 52 ? '' : ` scale(${r / 52})`}`}>
              <use href={`#${ids.roda}`} className="cm-roda" />
            </g>
          ))}
          {cabine.dianteiros[1] != null && <ParalamaDirecional x={cabine.dianteiros[1]} />}

          {corpos.map((corpo) => (
            <Carroceria key={`corpo${corpo.x0}`} corpo={corpo} ids={ids} detalhado={detalhado} logo={detalhado && !comCelulas} carga={comCelulas && CARGA_EM_CIMA.has(corpo.estilo)} />
          ))}
          <Cabine cabine={cabine} ids={ids} detalhado={detalhado} />
        </g>
      </Espelho.Provider>
    </svg>
  )

  if (!comCelulas) return svg

  // Com dados da carga: o quadro tem a proporção do desenho, para as células caírem em cima das carrocerias.
  const proporcao = viewBox.largura / viewBox.altura
  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ aspectRatio: `${viewBox.largura} / ${viewBox.altura}`, width: '100%', maxWidth: alturaMaxima ? `calc(${alturaMaxima} * ${proporcao})` : undefined }}
    >
      {svg}
      <Rotulos areas={corpos.map((corpo) => corpo.area)} celulas={celulas} viewBox={viewBox} espelhado={espelhado} />
    </div>
  )
}
