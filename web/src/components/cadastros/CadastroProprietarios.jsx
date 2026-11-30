import { useState } from 'react'
import { atualizarProprietario, criarProprietario, excluirProprietario } from '../../services/frotaService.js'
import { maiusculas } from '../../utils/mascaras.js'
import { FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import ExcluirDialog from './ExcluirDialog.jsx'
import { inputClass, labelClass } from './estilos.js'

const proprietarioVazio = () => ({ codigo: '', nome: '' })

// Onde a pesquisa da lista procura.
const textosProprietario = (item) => [item.nome, item.codigo]

export default function CadastroProprietarios({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [proprietario, setProprietario] = useState(proprietarioVazio)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  const alterar = (campo, valor) => setProprietario((atual) => ({ ...atual, [campo]: valor }))
  const caminhoesDe = (id) => catalogos.veiculos.filter((veiculo) => veiculo.proprietario?.id === id).length

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setProprietario(proprietarioVazio())
  }

  async function submit(event) {
    event.preventDefault()
    if (!proprietario.codigo.trim() || !proprietario.nome.trim()) {
      setErro('Preencha o Código ATUA e o nome do proprietário.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      if (editingId) {
        await atualizarProprietario(editingId, proprietario)
        notify('Proprietário atualizado.')
      } else {
        const { reativado } = await criarProprietario(proprietario)
        notify(reativado ? 'Este Código ATUA estava inativo: o cadastro foi reativado.' : 'Proprietário cadastrado.')
      }
      await onRefresh()
      cancelarEdicao()
    } catch (submitError) {
      setErro(submitError.message || 'Não foi possível salvar o proprietário.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(modo) {
    await excluirProprietario(excluindo.id, modo)
    if (editingId === excluindo.id) cancelarEdicao()
    setExcluindo(null)
    await onRefresh()
    notify(modo === 'excluir' ? 'Proprietário excluído permanentemente.' : 'Proprietário inativado.')
  }

  const caminhoesExcluindo = excluindo ? caminhoesDe(excluindo.id) : 0

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,0.8fr)_1.2fr]">
      <FormularioCadastro
        titulo={editingId ? 'Editar proprietário' : 'Novo proprietário'}
        editando={Boolean(editingId)}
        onCancelarEdicao={cancelarEdicao}
        onSubmit={submit}
        erro={erro}
        salvando={salvando}
        rotuloSalvar="Cadastrar proprietário"
      >
        <label className={labelClass}>Código ATUA *
          <input value={proprietario.codigo} onChange={(e) => alterar('codigo', e.target.value)} maxLength={30} className={inputClass} />
        </label>
        <label className={labelClass}>Nome do proprietário *
          <input value={proprietario.nome} onChange={(e) => alterar('nome', maiusculas(e.target.value))} className={inputClass} />
        </label>
      </FormularioCadastro>

      <ListaCadastro
        titulo="Proprietários cadastrados"
        loading={catalogos.loading}
        erro={catalogos.error}
        onRefresh={onRefresh}
        vazio="Nenhum proprietário cadastrado."
        itens={catalogos.proprietarios}
        textos={textosProprietario}
        placeholder="Pesquisar por nome ou Código ATUA"
        renderItem={(item) => (
          <ItemCadastro
            key={item.id}
            titulo={item.nome}
            detalhes={[`Código ATUA ${item.codigo} · ${caminhoesDe(item.id)} caminhão(ões)`]}
            onEditar={() => {
              setEditingId(item.id)
              setErro('')
              setProprietario({ codigo: item.codigo, nome: item.nome })
            }}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir proprietário"
          nome={`${excluindo.nome} · Código ATUA ${excluindo.codigo}`}
          efeitos={caminhoesExcluindo ? `${caminhoesExcluindo} caminhão(ões) dele ficarão sem proprietário.` : ''}
          onCancelar={() => setExcluindo(null)}
          onConfirmar={excluir}
        />
      )}
    </div>
  )
}
