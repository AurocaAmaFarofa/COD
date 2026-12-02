// Galeria do desenho do caminhão, só para desenvolvimento: abre em /galeria-caminhoes.html com o
// `npm run dev` (o build de produção só leva o index.html). Serve para conferir todas as carrocerias,
// eixos, composições com dolly e os dados da carga em larguras diferentes, nos dois temas.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import Caminhao from '../components/Caminhao.jsx'
import { descreverComposicao, montarComposicao } from '../utils/caminhao.js'

const c = (eixos, tipo = 'carreta') => ({ placa: 'ABC1D23', eixos, tipo })

const CASOS = [
  ['Toco Baú', { tipo: 'Toco (sem carreta)', carroceriaTruck: 'Baú', eixos: 2 }],
  ['Truck Sider', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Sider', eixos: 3 }],
  ['Bitruck Graneleiro', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Graneleiro', eixos: 4 }],
  ['Truck 5 eixos Caçamba', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Caçamba', eixos: 5 }],
  ['Truck Frigorífico', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Baú Frigorífico', eixos: 3 }],
  ['Truck Tanque', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Tanque', eixos: 3 }],
  ['Truck Grade Baixa', { tipo: 'Truck (sem carreta)', carroceriaTruck: 'Grade Baixa', eixos: 3 }],
  ['Truck antigo (sem carroceria)', { tipo: 'Truck (sem carreta)', eixos: 3 }],
  ['Cavalo 4x2 + Sider 2', { tipo: 'Sider', eixosCavalo: 2, carretas: [c(2)] }],
  ['LS: cavalo 3 + Sider 3', { tipo: 'Sider', eixosCavalo: 3, carretas: [c(3)] }],
  ['Cavalo 8x4 + Baú 3', { tipo: 'Baú', eixosCavalo: 4, carretas: [c(3)] }],
  ['Frigorífico 3 + 3', { tipo: 'Baú Frigorífico', eixosCavalo: 3, carretas: [c(3)] }],
  ['Porta-contêiner 3 + 3', { tipo: 'Porta-contêiner', eixosCavalo: 3, carretas: [c(3)] }],
  ['Graneleiro 3 + 3', { tipo: 'Graneleiro', eixosCavalo: 3, carretas: [c(3)] }],
  ['Grade Baixa 3 + 3', { tipo: 'Grade Baixa', eixosCavalo: 3, carretas: [c(3)] }],
  ['Caçamba 3 + 3', { tipo: 'Caçamba', eixosCavalo: 3, carretas: [c(3)] }],
  ['Tanque 3 + 3', { tipo: 'Tanque', eixosCavalo: 3, carretas: [c(3)] }],
  ['Prancha 3 + 5', { tipo: 'Prancha', eixosCavalo: 3, carretas: [c(5)] }],
  ['Bitrem graneleiro 3 + 2 + 2', { tipo: 'Graneleiro', eixosCavalo: 3, carretas: [c(2), c(2)] }],
  ['Bitrem 3 + 3 + 3', { tipo: 'Graneleiro', eixosCavalo: 3, carretas: [c(3), c(3)] }],
  ['Rodotrem 3 + 2 + dolly 2 + 2', { tipo: 'Graneleiro', eixosCavalo: 3, carretas: [c(2), c(2, 'dolly'), c(2)] }],
  ['Rodotrem baú 3 + 3 + dolly 3 + 3', { tipo: 'Baú', eixosCavalo: 3, carretas: [c(3), c(3, 'dolly'), c(3)] }],
  ['Tritrem sider 3 + 2 + 2 + 2', { tipo: 'Sider', eixosCavalo: 3, carretas: [c(2), c(2), c(2)] }],
  ['Cadastro antigo (só total, 9 eixos)', { tipo: 'Graneleiro', eixos: 9, carretas: ['AAA1111', 'BBB2222'] }],
]

const CELULAS = [
  { rotulo: 'Mercadoria', valor: 'Soja em grãos', destaque: true },
  { rotulo: 'Peso', valor: '37.000 kg' },
  { rotulo: 'Destino', valor: 'Cooperativa Agroindustrial' },
  { rotulo: 'Origem', valor: 'Armazém Rio Verde' },
  { rotulo: 'Carga', valor: '#1042' },
  { rotulo: 'Tipo de carga', valor: 'Granel sólido' },
  { rotulo: 'Rota', valor: 'Rio Verde → Paranaguá' },
]

const COM_DADOS = [CASOS[9], CASOS[14], CASOS[18], CASOS[20], CASOS[1]]

function Galeria() {
  const [espelhado, setEspelhado] = useState(false)
  const [escuro, setEscuro] = useState(true)

  function trocarTema() {
    document.documentElement.dataset.tema = escuro ? 'claro' : 'escuro'
    setEscuro(!escuro)
  }

  return (
    <div className="min-h-screen space-y-8 p-6 text-white">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Galeria de caminhões (desenvolvimento)</h1>
        <button type="button" onClick={() => setEspelhado(!espelhado)} className="rounded-full border border-white/20 px-3 py-1 text-sm">
          {espelhado ? 'Cabine à direita' : 'Espelhar (cadastro)'}
        </button>
        <button type="button" onClick={trocarTema} className="rounded-full border border-white/20 px-3 py-1 text-sm">
          Tema {escuro ? 'claro' : 'escuro'}
        </button>
      </header>

      <section className="grid gap-4 lg:grid-cols-2">
        {CASOS.map(([nome, props]) => (
          <figure key={nome} className="cartao rounded-2xl p-3">
            <figcaption className="mb-2 text-xs font-semibold text-slate-300">
              {nome} <span className="font-normal text-slate-500">→ {descreverComposicao(montarComposicao(props))}</span>
            </figcaption>
            <div className="palco-caminhao rounded-xl px-3 pb-2 pt-4">
              <Caminhao {...props} espelhado={espelhado} className="mx-auto h-auto max-h-56 w-full" />
            </div>
            <div className="mt-2 flex h-12 w-28 items-end">
              <Caminhao {...props} compacto espelhado className="h-full w-full" />
            </div>
          </figure>
        ))}
      </section>

      <h2 className="text-lg font-bold">Dados da carga (modal), em larguras diferentes</h2>
      {COM_DADOS.map(([nome, props]) => (
        <section key={nome} className="space-y-3">
          <p className="text-xs font-semibold text-slate-300">{nome}</p>
          {[360, 640, 1100].map((largura) => (
            <div key={largura} className="palco-caminhao cartao rounded-2xl p-3" style={{ maxWidth: largura }}>
              <p className="mb-1 text-[11px] text-slate-500">{largura}px</p>
              <Caminhao {...props} celulas={CELULAS} alturaMaxima="15rem" espelhado={espelhado} />
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<Galeria />)
