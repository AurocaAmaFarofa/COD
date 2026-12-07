import { useState } from 'react'
import BuscaModal from '../BuscaModal.jsx'
import Caminhao from '../Caminhao.jsx'
import PreviaCaminhao from './PreviaCaminhao.jsx'
import ExcluirDialog from './ExcluirDialog.jsx'
import { CARROCERIAS_TRUCK, MAX_CARRETAS, TIPOS_CARROCERIA_VEICULO, TIPOS_SEM_CARRETA } from '../../config/veiculos.js'
import { atualizarVeiculo, criarVeiculo, excluirVeiculo } from '../../services/frotaService.js'
import { mascaraPlaca, placaValida } from '../../utils/mascaras.js'
import { LIMITES_EIXOS, eixosEstimados, minimoDeCarretas } from '../../utils/caminhao.js'
import { BotaoLupa, FormularioCadastro, ItemCadastro, ListaCadastro } from './comum.jsx'
import { botaoLink, botaoRemover, inputClass, labelClass } from './estilos.js'

const veiculoVazio = () => ({
  placa_cavalo: '',
  proprietario_id: '',
  tipo_carroceria: '',
  carroceria_truck: '', // só Truck/Toco
  eixos: '', // total: só Truck/Toco (o Toco tem sempre 2)
  eixos_cavalo: '',
  motorista_id: '',
  carretas: [], // [{ placa, eixos }]
  // Com 3 placas a do meio começa como dolly; true = o usuário marcou que ela é uma carreta.
  meio_e_carreta: false,
})

// Placas com o tipo de cada uma: com 3 placas, a do meio é o dolly (a não ser que seja marcada como carreta).
function comTipos(linhas, meioECarreta) {
  return linhas.map((linha, indice) => ({
    ...linha,
    tipo: linhas.length === 3 && indice === 1 && !meioECarreta ? 'dolly' : 'carreta',
  }))
}

const carretaVazia = () => ({ placa: '', eixos: '' })
const TOCO = 'Toco (sem carreta)'

// Nome do tipo com a carroceria do truck: "Truck (sem carreta) Baú".
const nomeDoTipo = (item) => [item.tipo_carroceria, item.carroceria_truck].filter(Boolean).join(' ')

// Inteiro dentro da faixa (ex.: LIMITES_EIXOS.cavalo) ou null.
function lerEixos(valor, { min, max }) {
  const numero = Number(valor)
  return String(valor).trim() !== '' && Number.isInteger(numero) && numero >= min && numero <= max ? numero : null
}

const textosMotorista = (motorista) => [motorista.nome, motorista.cpf]

// Onde a pesquisa da lista procura.
const textosVeiculo = (item) => [item.placa_cavalo, item.tipo_carroceria, item.carroceria_truck, ...item.carretas.map((carreta) => carreta.placa), item.motorista?.nome, item.motorista?.cpf, item.proprietario?.nome, item.proprietario?.codigo]

export default function CadastroVeiculos({ catalogos, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null)
  const [veiculo, setVeiculo] = useState(veiculoVazio)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [buscandoMotorista, setBuscandoMotorista] = useState(false)
  const [buscandoProprietario, setBuscandoProprietario] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  const alterar = (campo, valor) => setVeiculo((atual) => ({ ...atual, [campo]: valor }))
  const semCarreta = TIPOS_SEM_CARRETA.includes(veiculo.tipo_carroceria)
  // Total do conjunto (cavalo + carretas), mostrado abaixo das carretas.
  const totalConjunto = (Number(veiculo.eixos_cavalo) || 0) + veiculo.carretas.reduce((soma, carreta) => soma + (Number(carreta.eixos) || 0), 0)
  const alterarCarreta = (indice, campo, valor) =>
    alterar('carretas', veiculo.carretas.map((carreta, i) => (i === indice ? { ...carreta, [campo]: valor } : carreta)))
  // Mudou a quantidade de placas: a do meio volta a ser dolly.
  const trocarCarretas = (lista) =>
    setVeiculo((atual) => ({ ...atual, carretas: lista, meio_e_carreta: lista.length === 3 ? atual.meio_e_carreta : false }))
  const placas = comTipos(veiculo.carretas, veiculo.meio_e_carreta)
  const temDolly = placas.some((placa) => placa.tipo === 'dolly')
  // Nome de cada linha: "carreta 1", "dolly", "carreta 2"...
  const nomeDaLinha = (indice) => {
    if (placas[indice]?.tipo === 'dolly') return 'dolly'
    return `carreta ${temDolly && indice > 1 ? indice : indice + 1}`
  }
  const motorista = catalogos.motoristas.find((item) => item.id === veiculo.motorista_id)
  // Vínculo 1 para 1: avisa que o motorista vai sair do caminhão em que está hoje.
  const outroCaminhao = motorista?.veiculo && motorista.veiculo.id !== editingId ? motorista.veiculo : null

  function cancelarEdicao() {
    setEditingId(null)
    setErro('')
    setVeiculo(veiculoVazio())
  }

  function editar(item) {
    // Cadastro anterior aos eixos separados: o formulário já vem com uma estimativa para conferir.
    const estimado = eixosEstimados(item)
    const rigido = TIPOS_SEM_CARRETA.includes(item.tipo_carroceria)
    setEditingId(item.id)
    setErro('')
    setVeiculo({
      placa_cavalo: mascaraPlaca(item.placa_cavalo),
      proprietario_id: item.proprietario?.id ?? '',
      tipo_carroceria: item.tipo_carroceria,
      carroceria_truck: item.carroceria_truck ?? '',
      eixos: rigido ? (item.tipo_carroceria === TOCO ? '2' : String(item.eixos)) : '',
      eixos_cavalo: rigido ? '' : String(item.eixos_cavalo ?? estimado.cavalo ?? ''),
      motorista_id: item.motorista?.id ?? '',
      carretas: item.carretas.map((carreta, indice) => ({
        placa: mascaraPlaca(carreta.placa),
        eixos: String(carreta.eixos ?? estimado.carretas[indice] ?? ''),
      })),
      meio_e_carreta: item.carretas.length === 3 && !item.carretas.some((carreta) => carreta.tipo === 'dolly'),
    })
  }

  function trocarTipo(tipo) {
    setVeiculo((atual) => ({
      ...atual,
      tipo_carroceria: tipo,
      carroceria_truck: TIPOS_SEM_CARRETA.includes(tipo) ? atual.carroceria_truck : '',
      eixos: tipo === TOCO ? '2' : atual.tipo_carroceria === TOCO ? '' : atual.eixos,
      // Truck e toco não levam carreta; os demais abrem com a linha da 1ª carreta.
      carretas: TIPOS_SEM_CARRETA.includes(tipo)
        ? []
        : [...atual.carretas, ...Array.from({ length: Math.max(0, minimoDeCarretas(tipo) - atual.carretas.length) }, carretaVazia)],
      meio_e_carreta: TIPOS_SEM_CARRETA.includes(tipo) ? false : atual.meio_e_carreta,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    if (!placaValida(veiculo.placa_cavalo)) return setErro('Informe uma placa de cavalo válida (ABC-1234 ou ABC1D23).')
    if (!veiculo.tipo_carroceria) return setErro('Escolha o tipo de carroceria.')
    // Linhas de carreta totalmente vazias são ignoradas.
    const linhas = veiculo.carretas.filter((carreta) => carreta.placa.trim() || String(carreta.eixos).trim())
    const carretas = []
    for (const [indice, carreta] of comTipos(linhas, veiculo.meio_e_carreta).entries()) {
      const dolly = carreta.tipo === 'dolly'
      const nome = dolly ? 'do dolly' : `da carreta ${indice + 1}`
      if (!placaValida(carreta.placa)) return setErro(`Informe uma placa válida ${dolly ? 'para o dolly' : `para a carreta ${indice + 1}`}.`)
      const limites = dolly ? LIMITES_EIXOS.dolly : LIMITES_EIXOS.carreta
      const eixosCarreta = lerEixos(carreta.eixos, limites)
      if (!eixosCarreta) return setErro(`Informe os eixos ${nome} (de ${limites.min} a ${limites.max}).`)
      carretas.push({ placa: carreta.placa, eixos: eixosCarreta, tipo: carreta.tipo })
    }
    let eixos = null
    let eixosCavalo = null
    if (semCarreta) {
      if (!veiculo.carroceria_truck) return setErro('Escolha a carroceria do truck.')
      eixos = veiculo.tipo_carroceria === TOCO ? 2 : lerEixos(veiculo.eixos, LIMITES_EIXOS.total)
      if (!eixos) return setErro('Informe o total de eixos (de 3 a 5).')
    } else {
      eixosCavalo = lerEixos(veiculo.eixos_cavalo, LIMITES_EIXOS.cavalo)
      if (!eixosCavalo) return setErro('Informe os eixos do cavalo (de 2 a 4).')
      const total = eixosCavalo + carretas.reduce((soma, carreta) => soma + carreta.eixos, 0)
      if (total > 12) return setErro(`O conjunto ficou com ${total} eixos; o máximo é 12.`)
    }

    setSalvando(true)
    setErro('')
    try {
      const { meio_e_carreta: _meio, ...dados } = veiculo
      const corpo = { ...dados, carroceria_truck: semCarreta ? veiculo.carroceria_truck : null, eixos, eixos_cavalo: eixosCavalo, carretas }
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

        <div>
          <label htmlFor="proprietario_id" className={labelClass}>Proprietário geral</label>
          <div className="flex items-start gap-2">
            <select id="proprietario_id" value={veiculo.proprietario_id} onChange={(e) => alterar('proprietario_id', e.target.value)} className={inputClass}>
              <option value="">Sem proprietário</option>
              {catalogos.proprietarios.map((item) => (
                <option key={item.id} value={item.id} className="bg-slate-900">{item.nome} · Código ATUA {item.codigo}</option>
              ))}
            </select>
            <BotaoLupa rotulo="Pesquisar proprietário" onClick={() => setBuscandoProprietario(true)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <label className={labelClass}>Tipo de carroceria *
            <select value={veiculo.tipo_carroceria} onChange={(e) => trocarTipo(e.target.value)} className={inputClass}>
              <option value="">Selecione</option>
              {TIPOS_CARROCERIA_VEICULO.map((tipo) => (
                <option key={tipo} value={tipo} className="bg-slate-900">{tipo}</option>
              ))}
            </select>
          </label>
          {/* Truck/Toco: só o total. Com carreta: eixos do cavalo aqui e os de cada carreta lá embaixo. */}
          {semCarreta ? (
            <label className={labelClass}>Total de eixos *
              <input
                type="number"
                min={LIMITES_EIXOS.total.min}
                max={LIMITES_EIXOS.total.max}
                value={veiculo.eixos}
                onChange={(e) => alterar('eixos', e.target.value)}
                disabled={veiculo.tipo_carroceria === TOCO}
                title={veiculo.tipo_carroceria === TOCO ? 'O toco tem sempre 2 eixos.' : undefined}
                className={inputClass}
              />
            </label>
          ) : (
            <label className={labelClass}>Eixos do cavalo *
              <input type="number" min={LIMITES_EIXOS.cavalo.min} max={LIMITES_EIXOS.cavalo.max} value={veiculo.eixos_cavalo} onChange={(e) => alterar('eixos_cavalo', e.target.value)} disabled={!veiculo.tipo_carroceria} className={inputClass} />
            </label>
          )}
        </div>

        {semCarreta && (
          <label className={labelClass}>Carroceria do truck *
            <select value={veiculo.carroceria_truck} onChange={(e) => alterar('carroceria_truck', e.target.value)} className={inputClass}>
              <option value="">Selecione</option>
              {CARROCERIAS_TRUCK.map((tipo) => (
                <option key={tipo} value={tipo} className="bg-slate-900">{tipo}</option>
              ))}
            </select>
          </label>
        )}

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
              <button type="button" onClick={() => trocarCarretas([...veiculo.carretas, carretaVazia()])} className={botaoLink}>+ Adicionar carreta</button>
            )}
          </div>
          {semCarreta && <p className="text-xs text-slate-500">{veiculo.tipo_carroceria} não leva carreta.</p>}
          {!semCarreta && !veiculo.carretas.length && <p className="text-xs text-slate-500">Nenhuma carreta adicionada (até {MAX_CARRETAS}).</p>}
          {veiculo.carretas.map((carreta, indice) => (
            <div key={indice}>
            <div className="flex items-end gap-2">
              <label className="block flex-1 text-xs text-slate-300">Placa {placas[indice]?.tipo === 'dolly' ? 'do' : 'da'} {nomeDaLinha(indice)}
                <input
                  value={carreta.placa}
                  onChange={(e) => alterarCarreta(indice, 'placa', mascaraPlaca(e.target.value))}
                  className={`${inputClass} uppercase`}
                  placeholder="ABC1D23"
                />
              </label>
              <label className="block w-24 text-xs text-slate-300">Eixos *
                <input
                  type="number"
                  min={LIMITES_EIXOS[placas[indice]?.tipo === 'dolly' ? 'dolly' : 'carreta'].min}
                  max={LIMITES_EIXOS[placas[indice]?.tipo === 'dolly' ? 'dolly' : 'carreta'].max}
                  value={carreta.eixos}
                  onChange={(e) => alterarCarreta(indice, 'eixos', e.target.value)}
                  className={inputClass}
                />
              </label>
              <button type="button" onClick={() => trocarCarretas(veiculo.carretas.filter((_, i) => i !== indice))} className={`${botaoRemover} pb-3`}>Remover</button>
            </div>
            {/* 3 placas: a do meio já é o dolly; o usuário só marca se for uma carreta. */}
            {veiculo.carretas.length === 3 && indice === 1 && (
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300" title="Dolly: o engate com rodas entre duas carretas.">
                <input
                  type="checkbox"
                  checked={veiculo.meio_e_carreta}
                  onChange={(e) => alterar('meio_e_carreta', e.target.checked)}
                  className="size-3.5 accent-sky-300"
                />
                É uma carreta?
              </label>
            )}
            </div>
          ))}
          {!semCarreta && veiculo.tipo_carroceria && totalConjunto > 0 && (
            <p className="text-xs text-slate-400">
              Total do conjunto: <span className="font-semibold text-white">{totalConjunto} eixos</span>
              {totalConjunto > 12 && <span className="text-rose-300"> (máximo 12)</span>}
            </p>
          )}
        </div>
      </FormularioCadastro>

      {/* Coluna da direita: o caminhão sendo montado em cima e a lista embaixo. */}
      <div className="space-y-6">
      <PreviaCaminhao veiculo={{ ...veiculo, carretas: placas }} />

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
            titulo={`${mascaraPlaca(item.placa_cavalo)} · ${nomeDoTipo(item)}`}
            detalhes={[
              [
                `${item.eixos} eixos`,
                item.eixos_cavalo && `cavalo ${item.eixos_cavalo}`,
                item.carretas.length &&
                  `Carretas: ${item.carretas.map((carreta) => `${carreta.tipo === 'dolly' ? 'Dolly ' : ''}${mascaraPlaca(carreta.placa)}${carreta.eixos ? ` (${carreta.eixos})` : ''}`).join(', ')}`,
              ].filter(Boolean).join(' · '),
              item.motorista ? `Motorista: ${item.motorista.nome} (CPF ${item.motorista.cpf})` : 'Sem motorista vinculado',
              item.proprietario ? `Proprietário: ${item.proprietario.nome} (Código ATUA ${item.proprietario.codigo})` : '',
            ]}
            miniatura={<Caminhao compacto espelhado tipo={item.tipo_carroceria} carroceriaTruck={item.carroceria_truck} eixos={item.eixos} eixosCavalo={item.eixos_cavalo} carretas={item.carretas} className="h-full w-full" />}
            selecionado={editingId === item.id}
            onEditar={() => editar(item)}
            onExcluir={() => setExcluindo(item)}
          />
        )}
      />
      </div>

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

      {buscandoProprietario && (
        <BuscaModal
          titulo="Buscar proprietário"
          subtitulo="Pesquise pelo nome ou pelo Código ATUA e selecione o proprietário."
          placeholder="Digite o nome ou o Código ATUA"
          vazio="Nenhum proprietário encontrado."
          itens={catalogos.proprietarios}
          textos={(item) => [item.nome, item.codigo]}
          principal={(item) => item.nome}
          detalhe={(item) => `Código ATUA ${item.codigo}`}
          onSelecionar={(item) => {
            alterar('proprietario_id', item.id)
            setBuscandoProprietario(false)
          }}
          onFechar={() => setBuscandoProprietario(false)}
        />
      )}

      {excluindo && (
        <ExcluirDialog
          titulo="Excluir caminhão"
          nome={`${mascaraPlaca(excluindo.placa_cavalo)} · ${nomeDoTipo(excluindo)}`}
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
