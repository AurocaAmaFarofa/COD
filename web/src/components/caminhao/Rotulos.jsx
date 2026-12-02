import { useLayoutEffect, useRef, useState } from 'react'

// Dados da carga escritos sobre as carrocerias, em HTML por cima do SVG.
// O texto tem tamanho fixo em pixels (não encolhe com o desenho): em vez de diminuir a letra,
// mostra menos dados quando a carroceria fica pequena na tela. A ordem de "celulas" é a prioridade,
// e a 1ª carreta (a do cavalo) recebe os primeiros.

const COLUNA_MIN = 104 // px: largura mínima de um compartimento
const LINHA = 44 // px: rótulo + valor
const LINHA_COMPACTA = 24 // px: só o valor, quando a carroceria está baixa demais
const VAO = 4

// Quantos compartimentos cabem numa área de w x h pixels, e em que formato.
function capacidade(w, h) {
  const colunas = Math.floor((w + VAO) / (COLUNA_MIN + VAO))
  if (colunas < 1) return { colunas: 0, linhas: 0, compacto: false }
  if (h >= LINHA * 2 + VAO) return { colunas, linhas: 2, compacto: false }
  if (h >= LINHA) return { colunas, linhas: 1, compacto: false }
  if (h >= LINHA_COMPACTA) return { colunas, linhas: 1, compacto: true }
  return { colunas: 0, linhas: 0, compacto: false }
}

//   areas: [{ x, largura, baixo, alto }] em cm (uma por carroceria); viewBox do desenho em cm.
export default function Rotulos({ areas, celulas, viewBox, espelhado }) {
  const ref = useRef(null)
  const [largura, setLargura] = useState(0)

  useLayoutEffect(() => {
    const elemento = ref.current
    if (!elemento) return undefined
    const medir = () => setLargura(elemento.clientWidth)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  const escala = largura / viewBox.largura // px por cm
  // Distribui as células pelas carrocerias, da 1ª (a do cavalo) para trás.
  const blocos = []
  let proxima = 0
  for (const area of largura ? areas : []) {
    const formato = capacidade(area.largura * escala, (area.alto - area.baixo) * escala)
    const itens = celulas.slice(proxima, proxima + formato.colunas * formato.linhas)
    proxima += itens.length
    blocos.push({ area, itens, ...formato, colunas: Math.min(formato.colunas, Math.ceil(itens.length / Math.max(1, formato.linhas))) })
  }
  // Carroceria baixa demais na tela (conjunto longo no celular): mesmo assim mostra os primeiros dados,
  // numa linha compacta centrada na 1ª carreta, que pode passar um pouco da altura dela.
  if (blocos.length && !proxima) {
    const area = blocos[0].area
    const colunas = Math.max(1, Math.floor((area.largura * escala + VAO) / (COLUNA_MIN + VAO)))
    blocos[0] = { area, itens: celulas.slice(0, colunas), colunas, linhas: 1, compacto: true, forcado: true }
  }

  return (
    <div ref={ref} className="caminhao-rotulos" aria-hidden="true">
      {blocos.map(({ area, itens, colunas, linhas, compacto, forcado }, indice) => {
        if (!itens.length) return null
        const esquerda = espelhado ? viewBox.x + viewBox.largura - (area.x + area.largura) : area.x - viewBox.x
        const usadas = Math.min(linhas, Math.ceil(itens.length / colunas))
        return (
          <div
            key={indice}
            className="caminhao-area"
            style={{
              left: `${(esquerda / viewBox.largura) * 100}%`,
              width: `${(area.largura / viewBox.largura) * 100}%`,
              top: forcado
                ? `calc(${((-(area.alto + area.baixo) / 2 - viewBox.y) / viewBox.altura) * 100}% - ${LINHA_COMPACTA / 2}px)`
                : `${((-area.alto - viewBox.y) / viewBox.altura) * 100}%`,
              height: forcado ? `${LINHA_COMPACTA}px` : `${((area.alto - area.baixo) / viewBox.altura) * 100}%`,
              gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${usadas}, minmax(0, ${compacto ? LINHA_COMPACTA : LINHA * 1.4}px))`,
            }}
          >
            {itens.map((celula) => (
              <div key={celula.rotulo} className={`caminhao-celula ${celula.destaque ? 'caminhao-celula-destaque' : ''}`} title={`${celula.rotulo}: ${celula.valor}`}>
                {!compacto && <span className="caminhao-celula-rotulo">{celula.rotulo}</span>}
                <span className="caminhao-celula-valor">{celula.valor}</span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
