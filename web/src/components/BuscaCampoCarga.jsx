import BuscaClienteModal from './BuscaClienteModal.jsx'
import BuscaModal from './BuscaModal.jsx'
import { clientesDoCampo } from '../utils/regras.js'

// Pesquisa (botão de lupa) dos campos da carga que podem ter muitos cadastros:
// cliente, destinatário e mercadoria. "campo" é o id do campo; onSelecionar recebe o id escolhido.
export default function BuscaCampoCarga({ campo, catalogos, onSelecionar, onFechar }) {
  if (campo === 'mercadoria_id') {
    return (
      <BuscaModal
        titulo="Buscar mercadoria"
        subtitulo="Pesquise pelo nome e selecione a mercadoria."
        placeholder="Digite o nome da mercadoria"
        vazio="Nenhuma mercadoria encontrada."
        itens={catalogos.mercadorias ?? []}
        textos={(item) => [item.nome]}
        principal={(item) => item.nome}
        onSelecionar={(item) => onSelecionar(item.id)}
        onFechar={onFechar}
      />
    )
  }
  return (
    <BuscaClienteModal
      titulo={campo === 'cliente_id' ? 'Buscar cliente' : 'Buscar destinatário'}
      clientes={clientesDoCampo(catalogos.clientes, campo)}
      onSelecionar={onSelecionar}
      onFechar={onFechar}
    />
  )
}
