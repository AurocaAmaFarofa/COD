import { useState } from 'react'
import CadastroClientes from '../components/cadastros/CadastroClientes.jsx'
import CadastroMercadorias from '../components/cadastros/CadastroMercadorias.jsx'
import CadastroMotoristas from '../components/cadastros/CadastroMotoristas.jsx'
import CadastroProprietarios from '../components/cadastros/CadastroProprietarios.jsx'
import CadastroVeiculos from '../components/cadastros/CadastroVeiculos.jsx'

const ABAS = [
  { id: 'clientes', nome: 'Clientes', Componente: CadastroClientes },
  { id: 'motoristas', nome: 'Motoristas', Componente: CadastroMotoristas },
  { id: 'veiculos', nome: 'Caminhões', Componente: CadastroVeiculos },
  { id: 'proprietarios', nome: 'Proprietários', Componente: CadastroProprietarios },
  { id: 'mercadorias', nome: 'Mercadorias', Componente: CadastroMercadorias },
]

export default function CadastrosPage({ catalogos, onRefresh, notify }) {
  const [aba, setAba] = useState('clientes')
  const { Componente } = ABAS.find((item) => item.id === aba)

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-sky-300">Base operacional</p>
        <h1 className="mt-1 text-3xl font-semibold text-white">Cadastros</h1>
      </header>

      <div role="tablist" aria-label="Tipo de cadastro" className="flex flex-wrap gap-2">
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition ${
              aba === item.id ? 'bg-sky-300 text-slate-950' : 'border border-white/15 text-slate-300 hover:bg-white/10'
            }`}
          >
            {item.nome}
          </button>
        ))}
      </div>

      <Componente key={aba} catalogos={catalogos} onRefresh={onRefresh} notify={notify} />
    </section>
  )
}
