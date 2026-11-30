import BuscaModal from './BuscaModal.jsx'

const textosCliente = (cliente) => [cliente.nome, cliente.cnpj]

export default function BuscaClienteModal({ titulo, clientes, onSelecionar, onFechar }) {
  return (
    <BuscaModal
      titulo={titulo}
      subtitulo="Pesquise pelo nome ou CNPJ e selecione um cliente."
      placeholder="Digite o nome ou CNPJ"
      vazio="Nenhum cliente encontrado."
      itens={clientes}
      textos={textosCliente}
      principal={(cliente) => cliente.nome}
      detalhe={(cliente) => cliente.cnpj}
      onSelecionar={(cliente) => onSelecionar(cliente.id)}
      onFechar={onFechar}
    />
  )
}
