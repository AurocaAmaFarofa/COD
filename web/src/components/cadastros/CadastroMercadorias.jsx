import { useState } from 'react'
import { atualizarMercadoria, criarMercadoria, excluirMercadoria } from '../../services/mercadoriasService.js'
import { maiusculas } from '../../utils/mascaras.js'
import { FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import ExcluirDialog from './ExcluirDialog.jsx'
import { inputClass, labelClass } from './estilos.js'

// Onde a pesquisa da lista procura.
const textosMercadoria = (item) => [item.nome]

export default function CadastroMercadorias({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setNome('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!nome.trim()) {
      setErro('Informe o nome da mercadoria.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      if (editingId) {
        await atualizarMercadoria(editingId, { nome })
        notify('Mercadoria atualizada.')
      } else {
        const { reativado } = await criarMercadoria({ nome })
        notify(reativado ? 'Esta mercadoria estava inativa: o cadastro foi reativado.' : 'Mercadoria cadastrada.')
      }
      await onRefresh()
      cancelarEdicao()
    } catch (submitError) {
      setErro(submitError.message || 'Não foi possível salvar a mercadoria.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(modo) {
    await excluirMercadoria(excluindo.id, modo)
    if (editingId === excluindo.id) cancelarEdicao()
    setExcluindo(null)
    await onRefresh()
    notify(modo === 'excluir' ? 'Mercadoria excluída permanentemente.' : 'Mercadoria inativada.')
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,0.8fr)_1.2fr]">
      <FormularioCadastro
        titulo={editingId ? 'Editar mercadoria' : 'Nova mercadoria'}
        editando={Boolean(editingId)}
        onCancelarEdicao={cancelarEdicao}
        onSubmit={submit}
        erro={erro}
        salvando={salvando}
        rotuloSalvar="Cadastrar mercadoria"
      >
        <label className={labelClass}>Nome da mercadoria *
          <input value={nome} onChange={(e) => setNome(maiusculas(e.target.value))} className={inputClass} placeholder="EX.: AÇÚCAR CRISTAL" />
        </label>
      </FormularioCadastro>

      <ListaCadastro
        titulo="Mercadorias cadastradas"
        loading={catalogos.loading}
        erro={catalogos.error}
        onRefresh={onRefresh}
        vazio="Nenhuma mercadoria cadastrada."
        itens={catalogos.mercadorias}
        textos={textosMercadoria}
        placeholder="Pesquisar mercadoria"
        renderItem={(item) => (
          <ItemCadastro
            key={item.id}
            titulo={item.nome}
            onEditar={() => {
              setEditingId(item.id)
              setErro('')
              setNome(item.nome)
            }}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir mercadoria"
          nome={excluindo.nome}
          efeitos="Mercadoria em carga em andamento não pode ser excluída. Se já foi usada em carga, só pode ficar inativa."
          onCancelar={() => setExcluindo(null)}
          onConfirmar={excluir}
        />
      )}
    </div>
  )
}
