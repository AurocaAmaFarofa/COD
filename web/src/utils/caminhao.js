import { MAX_CARRETAS, TIPOS_SEM_CARRETA } from '../config/veiculos.js'

// Regras para desenhar o caminhão (componente Caminhao.jsx) a partir do cadastro:
// quantas carretas aparecem, que carroceria cada uma tem e onde ficam os eixos.

// Carroceria desenhada para cada tipo do cadastro.
const ESTILO_POR_TIPO = {
  'Truck (sem carreta)': 'bau',
  'Toco (sem carreta)': 'bau',
  Sider: 'sider',
  Graneleiro: 'graneleiro',
  'Grade Baixa': 'gradeBaixa',
  Baú: 'bau',
  'Baú Frigorífico': 'frigorifico',
  Caçamba: 'cacamba',
  Prancha: 'prancha',
  'Porta-contêiner': 'conteiner',
  Tanque: 'tanque',
}

// Total de eixos usado para estimar quando o cadastro não informa as partes.
const EIXOS_PADRAO = { 'Toco (sem carreta)': 2, 'Truck (sem carreta)': 3 }

// Limites dos campos (iguais aos da API e do db/010 e db/011). O Toco tem sempre 2 eixos.
export const LIMITES_EIXOS = {
  total: { min: 3, max: 5 }, // Truck
  cavalo: { min: 2, max: 4 },
  carreta: { min: 1, max: 5 },
  dolly: { min: 1, max: 3 },
}

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor))

// Número inteiro dentro da faixa, ou null (campo vazio ou inválido).
function inteiro(valor, { min, max }) {
  const numero = Number(valor)
  return valor !== '' && valor != null && Number.isInteger(numero) && numero >= min && numero <= max ? numero : null
}

// Placas do cadastro: [{ placa, eixos, tipo }]; aceita também só as placas (formato antigo).
const normalizar = (carretas) =>
  carretas.map((item) => (item && typeof item === 'object' ? { tipo: 'carreta', ...item } : { placa: item, eixos: null, tipo: 'carreta' }))

export const minimoDeCarretas = (tipo) => (TIPOS_SEM_CARRETA.includes(tipo) ? 0 : 1)

// Com 3 placas, a do meio pode ser um dolly (não é carreta: é o engate com rodas entre as duas carretas).
export const temDollyNoMeio = (carretas) => carretas.length === 3 && carretas[1]?.tipo === 'dolly'

// Eixos dianteiros e de tração. Cavalo/truck de 4 ou 5 eixos tem 2 dianteiros (bitruck).
function dividirCavalo(total) {
  const dianteiros = total >= 4 ? 2 : 1
  return { dianteiros, tracao: limitar(total - dianteiros, 1, 3) }
}

// Divide um total de eixos entre cavalo e carretas, como na estrada: LS 6 = 3 + 3; 2 carretas 7 = 3 + 2 + 2.
function estimar(total, quantidade) {
  const cavalo = total - 1 >= (quantidade === 1 ? 5 : 2 + quantidade * 2) ? 3 : 2
  const sobra = total - cavalo
  const base = Math.floor(sobra / quantidade)
  const extra = sobra % quantidade
  const carretas = Array.from({ length: quantidade }, (_, indice) => limitar(base + (indice < extra ? 1 : 0), 1, 4))
  return { cavalo, carretas }
}

// Cadastro -> tudo o que o desenho precisa.
//   tipo, carroceriaTruck (só Truck/Toco), eixos (total: Truck/Toco ou cadastro antigo), eixosCavalo,
//   carretas: [{ placa, eixos, tipo }].
// Resultado: { rigido, dianteiros, tracao, carretas: [{ eixos, dolly }], comDolly, totalEixos, ... }.
// carretas[i].dolly = eixos do dolly embaixo da frente da carreta i (só a partir da 2ª).
export function montarComposicao({ tipo, carroceriaTruck, eixos, eixosCavalo, carretas = [] }) {
  const tipoValido = ESTILO_POR_TIPO[tipo] ? tipo : 'Sider'
  const linhas = normalizar(carretas)
  const base = { tipo: tipoValido, estilo: ESTILO_POR_TIPO[tipoValido], toco: tipoValido === 'Toco (sem carreta)' }

  if (TIPOS_SEM_CARRETA.includes(tipoValido)) {
    // Desenha o que está gravado (cadastro antigo pode ter Toco com mais eixos).
    const total = inteiro(eixos, { min: 2, max: 5 }) ?? EIXOS_PADRAO[tipoValido]
    // Carroceria do truck ainda não informada (cadastro antigo): o desenho mostra só o contorno.
    const estilo = ESTILO_POR_TIPO[carroceriaTruck] ?? 'indefinida'
    return { ...base, estilo, rigido: true, comDolly: false, quantidade: 0, totalEixos: total, ...dividirCavalo(total), carretas: [] }
  }

  // Placa do meio como dolly: as carretas são a 1ª e a 3ª, e o dolly fica embaixo da frente da 2ª.
  const comDolly = temDollyNoMeio(linhas)
  const listaCarretas = comDolly ? [linhas[0], linhas[2]] : linhas
  const quantidade = limitar(Math.max(minimoDeCarretas(tipoValido), listaCarretas.length), 1, MAX_CARRETAS)

  // Estimativa só para o que não foi informado (cadastro antigo ou formulário pela metade).
  const estimativa = estimar(inteiro(eixos, { min: 2, max: 12 }) ?? 6, quantidade)
  const cavalo = inteiro(eixosCavalo, LIMITES_EIXOS.cavalo) ?? estimativa.cavalo
  const eixosDolly = comDolly ? inteiro(linhas[1].eixos, LIMITES_EIXOS.dolly) ?? 2 : 0

  const lista = Array.from({ length: quantidade }, (_, i) => {
    const eixosCarreta = inteiro(listaCarretas[i]?.eixos, LIMITES_EIXOS.carreta) ?? estimativa.carretas[i]
    const dolly = comDolly && i === 1 ? eixosDolly : 0
    return { eixos: eixosCarreta, dolly, soma: eixosCarreta + dolly }
  })

  return {
    ...base,
    rigido: false,
    comDolly,
    quantidade,
    ...dividirCavalo(cavalo),
    carretas: lista.map(({ eixos: e, dolly }) => ({ eixos: e, dolly })),
    totalEixos: cavalo + lista.reduce((soma, item) => soma + item.soma, 0),
  }
}

// Eixos que o formulário mostra ao editar um cadastro antigo (sem as partes): a mesma estimativa do desenho.
// Devolve um valor por placa, na ordem do cadastro.
export function eixosEstimados(veiculo) {
  const comp = montarComposicao({ tipo: veiculo.tipo_carroceria, eixos: veiculo.eixos, eixosCavalo: veiculo.eixos_cavalo, carretas: veiculo.carretas })
  if (comp.rigido) return { cavalo: null, carretas: [] }
  const cavalo = comp.dianteiros + comp.tracao
  if (temDollyNoMeio(normalizar(veiculo.carretas))) {
    return { cavalo, carretas: [comp.carretas[0].eixos, comp.carretas[1].dolly, comp.carretas[1].eixos] }
  }
  return { cavalo, carretas: comp.carretas.map((carreta) => carreta.eixos + carreta.dolly) }
}

// Texto para leitores de tela e para o selo da pré-visualização.
export function descreverComposicao({ tipo, totalEixos, quantidade, carretas = [] }) {
  const lista = quantidade ? ` e ${quantidade} carreta${quantidade > 1 ? 's' : ''}` : ''
  const dolly = carretas.some((carreta) => carreta.dolly) ? ' com dolly' : ''
  return `${tipo} com ${totalEixos} eixos${lista}${dolly}`
}

// Veículo da carga. Hoje a carga ainda não tem veículo (ele é escolhido no Gerenciamento de Risco);
// quando o back-end passar a mandar veiculo_id, o modal já mostra o caminhão cadastrado.
export function veiculoDaCarga(carga, veiculos = []) {
  if (!carga?.veiculo_id) return null
  return veiculos.find((veiculo) => veiculo.id === String(carga.veiculo_id)) ?? null
}
