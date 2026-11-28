import { useMemo, useState } from 'react'
import ModalBase from './ModalBase.jsx'

// Remove acentos e diferença de maiúsculas, para a busca achar "Sao" e "São".
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export default function BuscaClienteModal({ titulo, clientes, onSelecionar, onFechar }) {
  const [termo, setTermo] = useState('')

  const resultados = useMemo(() => {
    const busca = normalizar(termo.trim())
    return clientes.filter(
      (cliente) =>
        normalizar(cliente.nome).includes(busca) ||
        normalizar(cliente.cnpj).includes(busca),
    )
  }, [clientes, termo])

  return (
    <ModalBase title={titulo} subtitle="Pesquise pelo nome ou CNPJ e selecione um cliente." onClose={onFechar}>
      <input
        autoFocus
        type="search"
        value={termo}
        onChange={(event) => setTermo(event.target.value)}
        placeholder="Digite o nome ou CNPJ"
        aria-label="Pesquisar cliente"
        className="w-full rounded-xl border border-white/15 bg-[var(--campo)] px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-300/30"
      />
      <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
        {resultados.map((cliente) => (
          <li key={cliente.id}>
            <button
              type="button"
              onClick={() => onSelecionar(cliente.id)}
              className="w-full cursor-pointer rounded-xl border border-white/10 px-4 py-3 text-left text-sm text-white transition hover:bg-white/10"
            >
              <span className="block font-semibold">{cliente.nome}</span>
              <span className="block text-xs text-rtc-mist/70">{cliente.cnpj}</span>
            </button>
          </li>
        ))}
        {resultados.length === 0 && (
          <li className="py-6 text-center text-sm text-rtc-mist/70">Nenhum cliente encontrado.</li>
        )}
      </ul>
    </ModalBase>
  )
}
