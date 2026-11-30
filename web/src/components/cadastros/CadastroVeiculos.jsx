import { useState } from 'react'
import BuscaModal from '../BuscaModal.jsx'
import ExcluirDialog from './ExcluirDialog.jsx'
import { MAX_CARRETAS, TIPOS_CARROCERIA_VEICULO, TIPOS_SEM_CARRETA } from '../../config/veiculos.js'
import { atualizarVeiculo, criarVeiculo, excluirVeiculo } from '../../services/frotaService.js'
import { mascaraPlaca, placaValida } from '../../utils/mascaras.js'
import { BotaoLupa, FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import { botaoLink, botaoRemover, inputClass, labelClass } from './estilos.js'

const veiculoVazio = () => ({
  placa_cavalo: '',
  proprietario_id: '',
  tipo_carroceria: '',
  eixos: '',
  motorista_id: '',
  carretas: [],
})

const textosMotorista = (motorista) => [motorista.nome, motorista.cpf]

// Onde a pesquisa da lista procura.
const textosVeiculo = (item) => [item.placa_cavalo, item.tipo_carroceria, ...item.carretas, item.motorista?.nome, item.motorista?.cpf, item.proprietario?.nome, item.proprietario?.codigo]

export default function CadastroVeiculos({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [veiculo, setVeiculo] = useState(veiculoVazio)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [buscandoMotorista, setBuscandoMotorista] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  const alterar = (campo, valor) => setVeiculo((atual) => ({ ...atual, [campo]: valor }))
  const semCarreta = TIPOS_SEM_CARRETA.includes(veiculo.tipo_carroceria)
  const motorista = catalogos.motoristas.find((item) => item.id === veiculo.motorista_id)
  // Vínculo 1 para 1: avisa que o motorista vai sair do caminhão em que está hoje.
  const outroCaminhao = motorista?.veiculo && motorista.veiculo.id !== editingId ? motorista.veiculo : null

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setVeiculo(veiculoVazio())
  }

  function editar(item) {
    setEditingId(item.id)
    setErro('')
    setVeiculo({
      placa_cavalo: mascaraPlaca(item.placa_cavalo),
      proprietario_id: item.proprietario?.id ?? '',
      tipo_carroceria: item.tipo_carroceria,
      eixos: String(item.eixos),
      motorista_id: item.motorista?.id ?? '',
      carretas: item.carretas.map(mascaraPlaca),
    })
  }

  function trocarTipo(tipo) {
    setVeiculo((atual) => ({
      ...atual,
      tipo_carroceria: tipo,
      // Truck e toco não levam carreta.
      carretas: TIPOS_SEM_CARRETA.includes(tipo) ? [] : atual.carretas,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    if (!placaValida(veiculo.placa_cavalo)) return setErro('Informe uma placa de cavalo válida (ABC-1234 ou ABC1D23).')
    if (!veiculo.tipo_carroceria) return setErro('Escolha o tipo de carroceria.')
    if (!veiculo.eixos) return setErro('Informe a quantidade de eixos.')
    const carretas = veiculo.carretas.filter((placa) => placa.trim())
    if (carretas.some((placa) => !placaValida(placa))) return setErro('Há uma placa de carreta inválida.')

    setSalvando(true)
    setErro('')
    try {
      const corpo = { ...veiculo, eixos: Number(veiculo.eixos), carretas }
      if (editingId) {
        await atualizarVeiculo(editingId, corpo)
        notify('Caminhão atualizado.')
      } else {
        const { reativado } = await criarVeiculo(corpo)
        notify(reativado ? 'Esta placa estava inativa: o cadastro foi reativado.' : 'Caminhão cadastrado.')
      }
      await onRefresh()
      cancelarEdicao()
    } catch (submitError) {
      setErro(submitError.message || 'Não foi possível salvar o caminhão.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(modo) {
    await excluirVeiculo(excluindo.id, modo)
    if (editingId === excluindo.id) cancelarEdicao()
    setExcluindo(null)
    await onRefresh()
    notify(modo === 'excluir' ? 'Caminhão excluído permanentemente.' : 'Caminhão inativado.')
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.9fr)_1.1fr]">
      <FormularioCadastro
        titulo={editingId ? 'Editar caminhão' : 'Novo caminhão'}
        editando={Boolean(editingId)}
        onCancelarEdicao={cancelarEdicao}
        onSubmit={submit}
        erro={erro}
        salvando={salvando}
        rotuloSalvar="Cadastrar caminhão"
      >
        <label className={labelClass}>Placa do cavalo *
          <input value={veiculo.placa_cavalo} onChange={(e) => alterar('placa_cavalo', mascaraPlaca(e.target.value))} className={`${inputClass} uppercase`} placeholder="ABC1D23" />
        </label>

        <label className={labelClass}>Proprietário geral
          <select value={veiculo.proprietario_id} onChange={(e) => alterar('proprietario_id', e.target.value)} className={inputClass}>
            <option value="">Sem proprietário</option>
            {catalogos.proprietarios.map((item) => (
              <option key={item.id} value={item.id} className="bg-slate-900">{item.nome} · Código ATUA {item.codigo}</option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <label className={labelClass}>Tipo de carroceria *
            <select value={veiculo.tipo_carroceria} onChange={(e) => trocarTipo(e.target.value)} className={inputClass}>
              <option value="">Selecione</option>
              {TIPOS_CARROCERIA_VEICULO.map((tipo) => (
                <option key={tipo} value={tipo} className="bg-slate-900">{tipo}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>Eixos *
            <input type="number" min="2" max="12" value={veiculo.eixos} onChange={(e) => alterar('eixos', e.target.value)} className={inputClass} />
          </label>
        </div>

        <div>
          <span className={labelClass}>Motorista vinculado</span>
          <div className="flex items-start gap-2">
            <input
              readOnly
              value={motorista ? `${motorista.nome} · CPF ${motorista.cpf}` : ''}
              onClick={() => setBuscandoMotorista(true)}
              placeholder="Pesquise pelo CPF ou nome"
              aria-label="Motorista vinculado"
              className={`${inputClass} cursor-pointer`}
            />
            <BotaoLupa rotulo="Pesquisar motorista" onClick={() => setBuscandoMotorista(true)} />
          </div>
          {motorista && (
            <button type="button" onClick={() => alterar('motorista_id', '')} className={`${botaoRemover} mt-2`}>Desvincular motorista</button>
          )}
          {outroCaminhao && (
            <p className="aviso mt-2 text-xs">
              {motorista.nome} está vinculado ao caminhão {outroCaminhao.placa_cavalo}. Ao salvar, ele sai de lá e fica só neste.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-200">Carretas</p>
            {!semCarreta && veiculo.carretas.length < MAX_CARRETAS && (
              <button type="button" onClick={() => alterar('carretas', [...veiculo.carretas, ''])} className={botaoLink}>+ Adicionar carreta</button>
            )}
          </div>
          {semCarreta && <p className="text-xs text-slate-500">{veiculo.tipo_carroceria} não leva carreta.</p>}
          {!semCarreta && !veiculo.carretas.length && <p className="text-xs text-slate-500">Nenhuma carreta adicionada (até {MAX_CARRETAS}).</p>}
          {veiculo.carretas.map((placa, indice) => (
            <div key={indice} className="flex items-end gap-2">
              <label className="block flex-1 text-xs text-slate-300">Placa da carreta {indice + 1}
                <input
                  value={placa}
                  onChange={(e) => alterar('carretas', veiculo.carretas.map((item, i) => (i === indice ? mascaraPlaca(e.target.value) : item)))}
                  className={`${inputClass} uppercase`}
                  placeholder="ABC1D23"
                />
              </label>
              <button type="button" onClick={() => alterar('carretas', veiculo.carretas.filter((_, i) => i !== indice))} className={`${botaoRemover} pb-3`}>Remover</button>
            </div>
          ))}
        </div>
      </FormularioCadastro>

      <ListaCadastro
        titulo="Caminhões cadastrados"
        loading={catalogos.loading}
        erro={catalogos.error}
        onRefresh={onRefresh}
        vazio="Nenhum caminhão cadastrado."
        itens={catalogos.veiculos}
        textos={textosVeiculo}
        placeholder="Pesquisar por placa, motorista ou proprietário"
        renderItem={(item) => (
          <ItemCadastro
            key={item.id}
            titulo={`${mascaraPlaca(item.placa_cavalo)} · ${item.tipo_carroceria}`}
            detalhes={[
              `${item.eixos} eixos${item.carretas.length ? ` · Carretas: ${item.carretas.map(mascaraPlaca).join(', ')}` : ''}`,
              item.motorista ? `Motorista: ${item.motorista.nome} (CPF ${item.motorista.cpf})` : 'Sem motorista vinculado',
              item.proprietario ? `Proprietário: ${item.proprietario.nome} (Código ATUA ${item.proprietario.codigo})` : '',
            ]}
            onEditar={() => editar(item)}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />

      {buscandoMotorista && (
        <BuscaModal
          titulo="Buscar motorista"
          subtitulo="Pesquise pelo CPF ou pelo nome e selecione o motorista."
          placeholder="Digite o CPF ou nome"
          vazio="Nenhum motorista encontrado."
          itens={catalogos.motoristas}
          textos={textosMotorista}
          principal={(item) => item.nome}
          detalhe={(item) => `CPF ${item.cpf}${item.veiculo ? ` · Caminhão ${item.veiculo.placa_cavalo}` : ' · Sem caminhão'}`}
          onSelecionar={(item) => {
            alterar('motorista_id', item.id)
            setBuscandoMotorista(false)
          }}
          onFechar={() => setBuscandoMotorista(false)}
        />
      )}

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir caminhão"
          nome={`${mascaraPlaca(excluindo.placa_cavalo)} · ${excluindo.tipo_carroceria}`}
          efeitos={[
            excluindo.motorista && `${excluindo.motorista.nome} é desvinculado dele.`,
            excluindo.carretas.length && 'Ao excluir permanentemente, as carretas dele também são apagadas.',
          ].filter(Boolean).join(' ')}
          onCancelar={() => setExcluindo(null)}
          onConfirmar={excluir}
        />
      )}
    </div>
  )
}
