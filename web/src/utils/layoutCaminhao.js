// Onde fica cada peça do caminhão, em CENTÍMETROS, a partir da composição (montarComposicao).
// Só números: o desenho (components/caminhao/*) lê este resultado e não calcula posição nenhuma.
//
//   x cresce para a frente: 0 é a frente da cabine e tudo o que vem atrás tem x negativo.
//   Alturas são medidas do chão para cima (o SVG usa y = -altura).
//
// Medidas próximas das reais (cavalo de cabine avançada e implementos rodoviários brasileiros),
// arredondadas. A mesma carreta tem sempre o mesmo tamanho, com uma ou com três no conjunto.

export const RODA = 52 // raio do pneu 295/80 R22.5
export const RODA_PEQUENA = 40 // pneu 215/75 R17.5 (prancha rebaixada)
export const PASSO = 130 // entre eixos em tandem

export const CABINE = {
  comprimento: 235,
  eixo: -140, // 1º eixo dianteiro: balanço dianteiro de 1,40 m
  segundoEixo: -335, // 2º eixo direcional (cavalo 8x4 e bitruck)
  teto: { cavalo: 380, rigido: 315 }, // teto alto no cavalo; cabine de truck é mais baixa
}

const PINO_REI = 120 // da frente da carreta até o pino-rei
const VAO_BITREM = 40 // entre carretas apoiadas uma na outra (quinta roda na carreta da frente)
const VAO_DOLLY = 150 // entre carretas ligadas pelo dolly (espaço do cambão)
const PE_ATE_EIXO = 110 // folga entre o pé de apoio e a roda mais à frente

// Fundo da carroceria (piso) e topo, por estilo.
const BASE = { carreta: 125, rigido: 112, prancha: 82 }
const TOPO = {
  carreta: { bau: 405, sider: 405, frigorifico: 405, conteiner: 395, graneleiro: 320, gradeBaixa: 195, cacamba: 310, tanque: 345, prancha: 104 },
  rigido: { bau: 370, sider: 370, frigorifico: 370, graneleiro: 285, gradeBaixa: 185, cacamba: 265, tanque: 300, indefinida: 330 },
}
// Carrocerias altas e fechadas: o cavalo/truck leva defletor no teto para emendar com elas.
const COM_DEFLETOR = new Set(['bau', 'sider', 'frigorifico', 'conteiner'])
// Baixas: os dados da carga ficam numa "carga" desenhada em cima do piso.
export const CARGA_EM_CIMA = new Set(['gradeBaixa', 'prancha'])

// Comprimento padrão de cada carreta (caixa), conforme o conjunto.
function comprimentoPadrao(comp, indice) {
  const { quantidade, comDolly, estilo } = comp
  if (quantidade === 1) return estilo === 'prancha' ? 1400 : comp.carretas[0].eixos >= 3 ? 1480 : 1300
  if (comDolly) return 960 // rodotrem: duas de ~9,6 m
  if (quantidade === 2) return indice === 0 ? 740 : 860 // bitrem
  return 760 // tritrem
}

// Comprimento da carroceria do truck pelo total de eixos (toco ~6,4 m; truck 8,3 m; bitruck 9,3 m).
const COMPRIMENTO_RIGIDO = { 2: 640, 3: 830, 4: 930, 5: 1030 }

// n eixos em tandem com o centro em "centro", do mais de trás para o mais da frente.
const tandem = (centro, n) => Array.from({ length: n }, (_, k) => centro + (k - (n - 1) / 2) * PASSO)

// Área onde os dados da carga são escritos em cada carroceria (retângulo em cm).
function areaDoCorpo(corpo) {
  const { estilo, x0, x1, base, topo } = corpo
  if (CARGA_EM_CIMA.has(estilo)) {
    // Em cima do piso, no lugar da carga (na prancha, atrás do pescoço).
    const fim = estilo === 'prancha' ? x1 - 320 : x1 - 50
    return { x: x0 + 60, largura: fim - x0 - 60, baixo: topo + 12, alto: topo + 200 }
  }
  const margem = estilo === 'tanque' ? 90 : 45
  const vertical = estilo === 'tanque' ? 45 : 28
  return { x: x0 + margem, largura: x1 - x0 - margem * 2, baixo: base + vertical + 10, alto: topo - vertical }
}

// Tanque de combustível no maior vão entre a cabine (ou o 2º eixo direcional) e a 1ª roda de tração.
function vaoDoTanque(dianteiros, traseiros) {
  const inicio = (dianteiros.length === 2 ? dianteiros[1] - RODA : -CABINE.comprimento) - 15
  const fim = traseiros[traseiros.length - 1] + RODA + 15
  if (inicio - fim < 110) return null
  return { x0: Math.max(fim, inicio - 150), x1: inicio }
}

export function layoutCaminhao(comp) {
  const dianteiros = comp.dianteiros === 2 ? [CABINE.eixo, CABINE.segundoEixo] : [CABINE.eixo]
  const ultimoDianteiro = dianteiros[dianteiros.length - 1]
  const teto = comp.rigido ? CABINE.teto.rigido : CABINE.teto.cavalo
  const rodas = dianteiros.map((x) => ({ x, r: RODA }))
  const corpos = []
  const carretas = []
  let cavalo = null
  let rigido = null

  if (comp.rigido) {
    // Truck/Toco: distância do (último) eixo dianteiro ao centro do conjunto traseiro.
    const entre = dianteiros.length === 2 ? { 1: 380, 2: 420, 3: 440 } : { 1: 480, 2: 540, 3: 560 }
    const traseiros = tandem(ultimoDianteiro - entre[comp.tracao], comp.tracao)
    const x1 = -CABINE.comprimento - 15
    const L = Math.max(COMPRIMENTO_RIGIDO[comp.totalEixos] ?? 830, x1 - traseiros[0] + 160)
    const corpo = { estilo: comp.estilo, x0: x1 - L, x1, base: BASE.rigido, topo: TOPO.rigido[comp.estilo] ?? TOPO.rigido.bau }
    corpos.push({ ...corpo, area: areaDoCorpo(corpo) })
    rigido = { traseiros, tanque: vaoDoTanque(dianteiros, traseiros), fimChassi: corpo.x0 + 20 }
    rodas.push(...traseiros.map((x) => ({ x, r: RODA })))
  } else {
    // Cavalo: centro da tração a ~3,6 m do eixo dianteiro; quinta roda um pouco à frente dele.
    const entre = dianteiros.length === 2 ? 290 + (comp.tracao - 1) * 65 : comp.tracao === 1 ? 360 : 300 + (comp.tracao - 1) * 65
    const centro = ultimoDianteiro - entre
    const traseiros = tandem(centro, comp.tracao)
    const quintaRoda = centro + (comp.tracao > 1 ? 35 : 25)
    cavalo = { traseiros, quintaRoda, fimChassi: traseiros[0] - 85, tanque: vaoDoTanque(dianteiros, traseiros) }
    rodas.push(...traseiros.map((x) => ({ x, r: RODA })))

    let x1 = quintaRoda + PINO_REI
    for (let i = 0; i < comp.quantidade; i += 1) {
      const { eixos: n, dolly: nDolly } = comp.carretas[i]
      const prancha = comp.estilo === 'prancha'
      const raio = prancha ? RODA_PEQUENA : RODA
      // Bitrem/tritrem: os eixos desta carreta ficam atrás da caixa, embaixo da frente da próxima.
      const emCadeia = !comp.comDolly && i < comp.quantidade - 1
      const anterior = carretas[i - 1]
      const pinoRei = x1 - PINO_REI
      // Pé de apoio: atrás do pino-rei e longe das rodas da carreta da frente (bitrem).
      const pe = Math.min(pinoRei - 230, anterior?.cauda != null ? anterior.cauda - 40 : Infinity)
      const balanco = comp.quantidade === 1 ? 220 : 150 // da traseira até o último eixo
      let L = comprimentoPadrao(comp, i)
      if (!emCadeia) L = Math.max(L, x1 - pe + PE_ATE_EIXO + (n - 1) * PASSO + balanco)
      const x0 = x1 - L

      let eixos
      let quintaRodaTraseira = null
      let cauda = null
      if (emCadeia) {
        quintaRodaTraseira = x0 - VAO_BITREM - PINO_REI
        eixos = tandem(quintaRodaTraseira - 25, n)
        cauda = eixos[0] - 80
      } else {
        eixos = Array.from({ length: n }, (_, k) => x0 + balanco + k * PASSO)
      }

      let dolly = null
      if (nDolly && anterior) {
        // Dolly embaixo do pino-rei desta carreta, puxado pelo cambão preso na traseira da carreta da frente.
        const eixosDolly = tandem(pinoRei, nDolly)
        dolly = { eixos: eixosDolly, quintaRoda: pinoRei, frente: eixosDolly[eixosDolly.length - 1] + 75, engate: anterior.x0 + 12 }
        rodas.push(...eixosDolly.map((x) => ({ x, r: RODA })))
      }

      const base = prancha ? BASE.prancha : BASE.carreta
      const corpo = { estilo: comp.estilo, x0, x1, base, topo: TOPO.carreta[comp.estilo] }
      corpos.push({ ...corpo, area: areaDoCorpo(corpo) })
      carretas.push({ x0, x1, base, pinoRei, pe, eixos, raio, quintaRoda: quintaRodaTraseira, cauda, dolly, engateTraseiro: Boolean(comp.comDolly && i === 0) })
      rodas.push(...eixos.map((x) => ({ x, r: raio })))

      x1 = emCadeia ? x0 - VAO_BITREM : x0 - VAO_DOLLY
    }
  }

  const primeiro = corpos[0]
  const defletor = COM_DEFLETOR.has(primeiro.estilo) && primeiro.topo > teto + 20 ? primeiro.topo - 8 : null
  const cabine = { teto, dianteiros, defletor }

  // Moldura do desenho: do fim da última carroceria/chassi até o retrovisor (x = 22).
  const inicio = Math.min(...corpos.map((corpo) => corpo.x0), ...carretas.map((c) => c.cauda ?? Infinity), cavalo?.fimChassi ?? Infinity) - 30
  const alto = Math.max(teto, defletor ?? 0, ...corpos.map((corpo) => Math.max(corpo.topo, corpo.area.alto))) + 25
  const fim = 32
  return {
    comp,
    cabine,
    cavalo,
    rigido,
    carretas,
    corpos,
    rodas,
    viewBox: { x: inicio, y: -alto, largura: fim - inicio, altura: alto + 18 },
  }
}
