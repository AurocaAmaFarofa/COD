import { useState } from 'react'
import ExcluirDialog from './ExcluirDialog.jsx'
import { atualizarMotorista, criarMotorista, excluirMotorista } from '../../services/frotaService.js'
import { maiusculas, mascaraCpf, mascaraTelefone } from '../../utils/mascaras.js'
import { FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import { inputClass, labelClass } from './estilos.js'

const motoristaVazio = () => ({ nome: '', cpf: '', telefone: '', codigo_atua: '' })

// Onde a pesquisa da lista procura.
const textosMotorista = (item) => [item.nome, item.cpf, item.codigo_atua, item.telefone, item.veiculo?.placa_cavalo]

export default function CadastroMotoristas({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [motorista, setMotorista] = useState(motoristaVazio)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  const alterar = (campo, valor) => setMotorista((atual) => ({ ...atual, [campo]: valor }))

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setMotorista(motoristaVazio())
  }

  function editar(item) {
    setEditingId(item.id)
    setErro('')
    setMotorista({ nome: item.nome, cpf: item.cpf, telefone: mascaraTelefone(item.telefone), codigo_atua: item.codigo_atua ?? '' })
  }

  async function submit(event) {
    event.preventDefault()
    if (!motorista.nome.trim() || !motorista.cpf.trim() || !motorista.codigo_atua.trim()) {
      setErro('Preencha o nome, o CPF e o Código ATUA do motorista.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      if (editingId) {
        await atualizarMotorista(editingId, motorista)
        notify('Motorista atualizado.')
      } else {
        const { reativado } = await criarMotorista(motorista)
        notify(reativado ? 'Este CPF estava inativo: o cadastro foi reativado.' : 'Motorista cadastrado.')
      }
      await onRefresh()
      cancelarEdicao()
    } catch (submitError) {
      setErro(submitError.message || 'Não foi possível salvar o motorista.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(modo) {
    await excluirMotorista(excluindo.id, modo)
    if (editingId === excluindo.id) cancelarEdicao()
    setExcluindo(null)
    await onRefresh()
    notify(modo === 'excluir' ? 'Motorista excluído permanentemente.' : 'Motorista inativado.')
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,0.8fr)_1.2fr]">
      <FormularioCadastro
        titulo={editingId ? 'Editar motorista' : 'Novo motorista'}
        editando={Boolean(editingId)}
        onCancelarEdicao={cancelarEdicao}
        onSubmit={submit}
        erro={erro}
        salvando={salvando}
        rotuloSalvar="Cadastrar motorista"
      >
        <label className={labelClass}>Nome *
          <input value={motorista.nome} onChange={(e) => alterar('nome', maiusculas(e.target.value))} className={inputClass} />
        </label>
        <label className={labelClass}>Código ATUA *
          <input value={motorista.codigo_atua} onChange={(e) => alterar('codigo_atua', e.target.value)} maxLength={30} className={inputClass} />
        </label>
        <label className={labelClass}>CPF *
          <input value={motorista.cpf} onChange={(e) => alterar('cpf', mascaraCpf(e.target.value))} inputMode="numeric" className={inputClass} placeholder="000.000.000-00" />
        </label>
        <label className={labelClass}>Telefone
          <input value={motorista.telefone} onChange={(e) => alterar('telefone', mascaraTelefone(e.target.value))} inputMode="tel" className={inputClass} placeholder="(69) 99999-0000" />
        </label>
        <p className="text-xs text-slate-400">O caminhão do motorista é escolhido no cadastro do caminhão.</p>
      </FormularioCadastro>

      <ListaCadastro
        titulo="Motoristas cadastrados"
        loading={catalogos.loading}
        erro={catalogos.error}
        onRefresh={onRefresh}
        vazio="Nenhum motorista cadastrado."
        itens={catalogos.motoristas}
        textos={textosMotorista}
        placeholder="Pesquisar por nome, CPF, Código ATUA ou placa"
        renderItem={(item) => (
          <ItemCadastro
            key={item.id}
            titulo={item.nome}
            detalhes={[
              `${item.codigo_atua ? `Código ATUA ${item.codigo_atua}` : 'Sem Código ATUA'} · CPF ${item.cpf}${item.telefone ? ` · ${mascaraTelefone(item.telefone)}` : ''}`,
              item.veiculo ? `Caminhão ${item.veiculo.placa_cavalo}` : 'Sem caminhão vinculado',
            ]}
            onEditar={() => editar(item)}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir motorista"
          nome={`${excluindo.nome} · CPF ${excluindo.cpf}`}
          efeitos={excluindo.veiculo ? `Ele é desvinculado do caminhão ${excluindo.veiculo.placa_cavalo}.` : ''}
          onCancelar={() => setExcluindo(null)}
          onConfirmar={excluir}
        />
      )}
    </div>
  )
}
