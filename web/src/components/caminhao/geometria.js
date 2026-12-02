import { createContext, useId, useMemo } from 'react'

// Ajudantes do desenho do caminhão (sem componentes). Coordenadas: x em cm (0 = frente da cabine),
// y = -altura (o chão é y = 0).

// true quando o desenho está espelhado: os textos são desvirados um a um (Texto, em base.jsx).
export const Espelho = createContext(false)

// Retângulo entre duas posições x e duas alturas (do chão para cima).
export const caixa = (x0, x1, baixo, alto) => ({ x: x0, y: -alto, width: x1 - x0, height: alto - baixo })

// Posições espalhadas por igual entre inicio e fim, com passo próximo de "passo" (colunas, cintas, fueiros).
export function divisoes(inicio, fim, passo) {
  const partes = Math.max(1, Math.round((fim - inicio) / passo))
  return Array.from({ length: partes - 1 }, (_, i) => inicio + ((i + 1) * (fim - inicio)) / partes)
}
export const verticais = (xs, baixo, alto) => xs.map((x) => `M${x} ${-baixo}V${-alto}`).join('')

const NOMES = ['cabine', 'reflexo', 'carroceria', 'frigo', 'vidro', 'metal', 'metalH', 'tanque', 'cromo', 'prato', 'cubo', 'pneu', 'farol', 'oclusao', 'sombra', 'lona', 'corrugado', 'roda']

// Ids únicos por desenho (há vários na mesma tela: lista, pré-visualização, modal).
export function useIds() {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  return useMemo(() => Object.fromEntries(NOMES.map((nome) => [nome, `${base}${nome}`])), [base])
}
