import { useState } from 'react'
import BuscaModal from '../BuscaModal.jsx'
import { atualizarCliente, criarCliente, excluirCliente } from '../../services/clientesService.js'
import { buscarCidades } from '../../services/frotaService.js'
import { maiusculas, mascaraCnpj, mascaraTelefone } from '../../utils/mascaras.js'
import { BotaoLupa, FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import ExcluirDialog from './ExcluirDialog.jsx'
import { botaoLink, botaoRemover, inputClass, labelClass } from './estilos.js'

const clienteVazio = () => ({
  nome: '',
  cnpj: '',
  email: '',
  template: '',
  remetente: false,
  destinatario: false,
  contatos: [],
  locais: [],
})

const localVazio = () => ({ nome: '', cidade_id: null, cidade_rotulo: '', padrao: '' })

// Nome do local em maiúsculas. O hífen fica reservado para separar o nome da cidade.
const nomeLocal = (valor) => valor.toLocaleUpperCase('pt-BR').replace(/-/g, ' ')

// Padrão do sistema: "NOME-CIDADE UF".
const descricaoLocal = (local) =>
  local.nome.trim() && local.cidade_rotulo ? `${local.nome.trim().replace(/\s+/g, ' ')}-${local.cidade_rotulo}` : ''

const buscar = (termo, signal) => buscarCidades(termo, signal)

// Onde a pesquisa da lista procura.
const textosCliente = (item) => [item.nome, item.cnpj, item.email, ...item.contatos, ...item.locais.map((local) => local.descricao)]

export default function CadastroClientes({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [cliente, setCliente] = useState(clienteVazio)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  // Índice do local cuja cidade está sendo pesquisada; null = busca fechada.
  const [localBusca, setLocalBusca] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const alterar = (campo, valor) => setCliente((atual) => ({ ...atual, [campo]: valor }))
  const alterarLocal = (indice, campo, valor) =>
    setCliente((atual) => ({
      ...atual,
      locais: atual.locais.map((local, i) => (i === indice ? { ...local, [campo]: valor } : local)),
    }))
  const alterarContato = (indice, valor) =>
    setCliente((atual) => ({ ...atual, contatos: atual.contatos.map((item, i) => (i === indice ? valor : item)) }))

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setCliente(clienteVazio())
  }

  function editar(item) {
    setEditingId(item.id)
    setErro('')
    setCliente({
      nome: item.nome,
      cnpj: item.cnpj,
      email: item.email ?? '',
      template: item.template ?? '',
      remetente: item.remetente,
      destinatario: item.destinatario,
      contatos: item.contatos.map(mascaraTelefone),
      locais: item.locais.map((local) => ({
        id: local.id,
        nome: local.nome,
        cidade_id: local.cidade_id,
        cidade_rotulo: `${local.cidade.toLocaleUpperCase('pt-BR')} ${local.uf}`,
        padrao: local.padrao ?? '',
      })),
    })
  }

  function selecionarCidade(cidade) {
    alterarLocal(localBusca, 'cidade_id', cidade.id)
    alterarLocal(localBusca, 'cidade_rotulo', cidade.rotulo)
    setLocalBusca(null)
  }

  async function submit(event) {
    event.preventDefault()
    setSalvando(true)
    setErro('')
    try {
      const corpo = {
        ...cliente,
        contatos: cliente.contatos.filter((telefone) => telefone.trim()),
        locais: cliente.locais.map(({ id, nome, cidade_id, padrao }) => ({ id, nome, cidade_id, padrao })),
      }
      if (editingId) {
        await atualizarCliente(editingId, corpo)
        notify('Cliente atualizado.')
      } else {
        const { reativado } = await criarCliente(corpo)
        notify(reativado ? 'Este CNPJ estava inativo: o cadastro foi reativado.' : 'Cliente cadastrado.')
      }
      await onRefresh()
      cancelarEdicao()
    } catch (submitError) {
      setErro(submitError.message || 'Não foi possível salvar o cliente.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(modo) {
    await excluirCliente(excluindo.id, modo)
    if (editingId === excluindo.id) cancelarEdicao()
    setExcluindo(null)
    await onRefresh()
    notify(modo === 'excluir' ? 'Cliente excluído permanentemente.' : 'Cliente inativado.')
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.9fr)_1.1fr]">
      <FormularioCadastro
        titulo={editingId ? 'Editar cliente' : 'Novo cliente'}
        editando={Boolean(editingId)}
        onCancelarEdicao={cancelarEdicao}
        onSubmit={submit}
        erro={erro}
        salvando={salvando}
        rotuloSalvar="Cadastrar cliente"
      >
        <label className={labelClass}>Nome do cliente *
          <input value={cliente.nome} onChange={(e) => alterar('nome', maiusculas(e.target.value))} className={inputClass} />
        </label>
        <label className={labelClass}>CNPJ *
          <input value={cliente.cnpj} onChange={(e) => alterar('cnpj', mascaraCnpj(e.target.value))} inputMode="numeric" className={inputClass} placeholder="00.000.000/0000-00" />
        </label>
        <label className={labelClass}>E-mail do cliente
          <input type="email" value={cliente.email} onChange={(e) => alterar('email', e.target.value)} className={inputClass} placeholder="contato@empresa.com.br" />
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-200">Tipo do cliente *</legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={cliente.destinatario} onChange={(e) => alterar('destinatario', e.target.checked)} className="h-4 w-4 rounded border-white/15 bg-slate-950 accent-sky-300" />
            Destinatário (quem recebe)
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={cliente.remetente} onChange={(e) => alterar('remetente', e.target.checked)} className="h-4 w-4 rounded border-white/15 bg-slate-950 accent-sky-300" />
            Remetente (quem envia)
          </label>
        </fieldset>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-200">Contatos do cliente</p>
            <button type="button" onClick={() => alterar('contatos', [...cliente.contatos, ''])} className={botaoLink}>+ Adicionar telefone</button>
          </div>
          {cliente.contatos.map((telefone, indice) => (
            <div key={indice} className="flex items-end gap-2">
              <label className="block flex-1 text-xs text-slate-300">Telefone {indice + 1}
                <input value={telefone} onChange={(e) => alterarContato(indice, mascaraTelefone(e.target.value))} inputMode="tel" className={inputClass} placeholder="(69) 99999-0000" />
              </label>
              <button type="button" onClick={() => alterar('contatos', cliente.contatos.filter((_, i) => i !== indice))} className={`${botaoRemover} pb-3`}>Remover</button>
            </div>
          ))}
          {!cliente.contatos.length && <p className="text-xs text-slate-500">Nenhum telefone adicionado.</p>}
        </div>

        <label className={labelClass}>Template padrão
          <textarea value={cliente.template} onChange={(e) => alterar('template', e.target.value)} rows="2" className={inputClass} />
        </label>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-200">Locais de embarque {cliente.remetente ? '*' : ''}</p>
            <button type="button" onClick={() => alterar('locais', [...cliente.locais, localVazio()])} className={botaoLink}>+ Adicionar local</button>
          </div>
          {cliente.locais.map((local, indice) => (
            <div key={local.id ?? `novo-${indice}`} className="cartao space-y-3 rounded-xl p-3">
              <label className="block text-xs text-slate-300">Nome do local *
                <input value={local.nome} onChange={(e) => alterarLocal(indice, 'nome', nomeLocal(e.target.value))} className={`${inputClass} uppercase`} placeholder="EX.: UNIDADE NORTE" />
              </label>
              <div>
                <span className="block text-xs text-slate-300">Cidade *</span>
                <div className="flex items-start gap-2">
                  <input readOnly value={local.cidade_rotulo} onClick={() => setLocalBusca(indice)} placeholder="Pesquise a cidade" className={`${inputClass} cursor-pointer`} aria-label="Cidade do local" />
                  <BotaoLupa rotulo="Pesquisar cidade" onClick={() => setLocalBusca(indice)} />
                </div>
              </div>
              {descricaoLocal(local) && (
                <p className="text-xs text-slate-400">Salvo como: <span className="font-semibold text-sky-200">{descricaoLocal(local)}</span></p>
              )}
              <label className="block text-xs text-slate-300">Padrão deste local
                <input value={local.padrao} onChange={(e) => alterarLocal(indice, 'padrao', e.target.value)} className={inputClass} placeholder="Ex.: lona sem rasgos" />
              </label>
              <button type="button" onClick={() => alterar('locais', cliente.locais.filter((_, i) => i !== indice))} className={botaoRemover}>Remover local</button>
            </div>
          ))}
        </div>
      </FormularioCadastro>

      <ListaCadastro
        titulo="Clientes cadastrados"
        loading={catalogos.loading}
        erro={catalogos.error}
        onRefresh={onRefresh}
        vazio="Nenhum cliente cadastrado."
        itens={catalogos.clientes}
        textos={textosCliente}
        placeholder="Pesquisar por nome, CNPJ, local ou telefone"
        renderItem={(item) => (
          <ItemCadastro
            key={item.id}
            titulo={item.nome}
            detalhes={[
              `${item.cnpj} · ${[item.remetente && 'Remetente', item.destinatario && 'Destinatário'].filter(Boolean).join(' e ')}`,
              item.locais.length ? item.locais.map((local) => local.descricao).join(' · ') : 'Sem locais de embarque',
              item.contatos.length ? item.contatos.map(mascaraTelefone).join(' · ') : '',
              item.email,
            ]}
            onEditar={() => editar(item)}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir cliente"
          nome={`${excluindo.nome} · CNPJ ${excluindo.cnpj}`}
          efeitos="Cliente com carga em andamento não pode ser excluído. Cliente que já foi usado em carga só pode ficar inativo, para não apagar o histórico."
          onCancelar={() => setExcluindo(null)}
          onConfirmar={excluir}
        />
      )}

      {localBusca !== null && (
        <BuscaModal
          titulo="Buscar cidade"
          subtitulo="Lista oficial de municípios do IBGE. Dica: digite a UF no final (ex.: porto velho ro)."
          placeholder="Digite o nome da cidade"
          vazio="Nenhuma cidade encontrada."
          minimo={2}
          carregar={buscar}
          principal={(cidade) => cidade.rotulo}
          detalhe={(cidade) => `${cidade.nome} · ${cidade.uf}`}
          onSelecionar={selecionarCidade}
          onFechar={() => setLocalBusca(null)}
        />
      )}
    </div>
  )
}
