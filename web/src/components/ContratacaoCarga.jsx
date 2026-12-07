import { useEffect, useState } from 'react'
import { CAMPOS_CARGA } from '../config/camposCarga.js'
import { mascaraPlaca } from '../utils/mascaras.js'
import { moeda } from '../utils/formatadores.js'
import { camposContratacaoAusentes, camposContratacaoVisiveis, podeEditarCamposDoModulo, sugestaoDoVeiculo, valorAdiantamento } from '../utils/regras.js'
import BuscaModal from './BuscaModal.jsx'
import CampoCarga from './CampoCarga.jsx'

const CAMPOS = CAMPOS_CARGA.contratacao
const NUMERICOS = CAMPOS.filter((field) => ['number', 'currency', 'percent'].includes(field.type)).map((field) => field.id)

function rascunhoInicial(carga) {
  const dados = Object.fromEntries(CAMPOS.map((field) => [field.id, carga[field.id] ?? '']))
  dados.contratado = typeof carga.contratado === 'boolean' ? carga.contratado : null
  return dados
}

const textosMotorista = (item) => [item.nome, item.cpf, item.codigo_atua, item.veiculo?.placa_cavalo]

// Área da Contratação no modal da carga. Edita só com a carga na Contratação e usuário da Contratação;
// se a carga voltou ao Comercial, os dados continuam aqui em "somente leitura".
export default function ContratacaoCarga({ carga, usuario, catalogos, operacoes, notify, bloqueado, onMudou }) {
  const [draft, setDraft] = useState(() => rascunhoInicial(carga))
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [buscandoMotorista, setBuscandoMotorista] = useState(false)

  const editavel = podeEditarCamposDoModulo(usuario, carga, 'contratacao')
  const inicial = rascunhoInicial(carga)
  const mudou = CAMPOS.some(({ id }) => String(draft[id] ?? '') !== String(inicial[id] ?? ''))
  const emEdicao = (editavel && mudou) || buscandoMotorista
  useEffect(() => {
    onMudou(emEdicao)
  }, [emEdicao, onMudou])
  const naContratacao = carga.modulo_atual === 'contratacao'
  const motoristaAtual = catalogos.motoristas.find((item) => item.id === draft.motorista_id)

  function alterarCampo(campo, valor) {
    setDraft((atual) => {
      const proximo = { ...atual, [campo]: valor ?? '' }
      // Trocou o motorista: sugere tipo de veículo e carroceria pelo caminhão dele.
      if (campo === 'motorista_id') {
        const motorista = catalogos.motoristas.find((item) => item.id === valor)
        const veiculo = catalogos.veiculos.find((item) => item.id === motorista?.veiculo?.id)
        for (const [chave, sugerido] of Object.entries(sugestaoDoVeiculo(veiculo))) {
          if (sugerido) proximo[chave] = sugerido
        }
      }
      if (campo === 'forma_pagamento' && valor !== 'Outro') proximo.forma_pagamento_outro = ''
      return proximo
    })
    setFieldErrors((atual) => ({ ...atual, [campo]: '' }))
    setError('')
  }

  async function salvar() {
    const ausentes = camposContratacaoAusentes(draft, carga)
    if (ausentes.length) {
      setFieldErrors(Object.fromEntries(ausentes.map((campo) => [campo, 'Campo obrigatório.'])))
      setError('Todos os campos da Contratação são obrigatórios.')
      return
    }
    const dados = Object.fromEntries(CAMPOS.map(({ id }) => {
      const valor = draft[id]
      if (id === 'contratado') return [id, valor]
      if (valor === '' || valor == null) return [id, null]
      return [id, NUMERICOS.includes(id) ? Number(valor) : valor]
    }))
    setSalvando(true)
    try {
      await operacoes.salvarContratacao(carga.id, dados, carga)
      notify('Contratação salva.')
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível salvar a Contratação.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-white">Contratação</h3>
          <SeloContratado contratado={carga.contratado} />
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] ${editavel ? 'bg-sky-300/15 text-sky-200' : 'bg-white/5 text-slate-400'}`}>
          {editavel ? 'Pode editar' : 'Somente leitura'}
        </span>
      </header>

      {!naContratacao && carga.contratado == null ? (
        <p className="text-sm text-slate-400">Preenchida pela Contratação quando a carga chegar nesse módulo.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {camposContratacaoVisiveis(draft, carga).map((field) => (
              <div key={field.id} className={['contratado', 'forma_pagamento'].includes(field.id) ? 'sm:col-span-2' : ''}>
                <CampoCarga
                  field={field.id === 'percentual_adiantamento' ? { ...field, dica: dicaAdiantamento(draft) } : field}
                  value={draft[field.id]}
                  disabled={!editavel}
                  catalogos={catalogos}
                  carga={{ ...carga, ...draft }}
                  error={fieldErrors[field.id]}
                  onChange={(value) => alterarCampo(field.id, value)}
                  onSearch={() => setBuscandoMotorista(true)}
                />
                {field.id === 'motorista_id' && draft.motorista_id && (
                  <p className="mt-1 text-xs text-slate-400">
                    {motoristaAtual?.veiculo
                      ? `Com placas: caminhão ${mascaraPlaca(motoristaAtual.veiculo.placa_cavalo)}`
                      : motoristaAtual ? 'Sem placas: dá para salvar, mas a carga só avança depois de vincular um caminhão a ele.' : ''}
                  </p>
                )}
              </div>
            ))}
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-rose-950/50 px-3 py-2 text-sm text-rose-200">{error}</p>}
          {editavel && mudou && !bloqueado && (
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={salvar} disabled={salvando} className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-200 disabled:opacity-60">
                {salvando ? 'Salvando...' : 'Salvar Contratação'}
              </button>
            </div>
          )}
        </>
      )}

      {buscandoMotorista && (
        <BuscaModal
          titulo="Buscar motorista"
          subtitulo="Pesquise pelo nome, CPF, Código ATUA ou placa."
          placeholder="Digite o nome, CPF, código ou placa"
          vazio="Nenhum motorista encontrado."
          itens={catalogos.motoristas}
          textos={textosMotorista}
          principal={(item) => item.nome}
          detalhe={(item) => `CPF ${item.cpf} · ${item.veiculo ? `placa ${mascaraPlaca(item.veiculo.placa_cavalo)}` : 'sem placas'}`}
          onSelecionar={(item) => {
            alterarCampo('motorista_id', item.id)
            setBuscandoMotorista(false)
          }}
          onFechar={() => setBuscandoMotorista(false)}
        />
      )}
    </section>
  )
}

function dicaAdiantamento(dados) {
  const valor = valorAdiantamento(dados)
  return valor === null ? 'Calculado sobre o valor fechado com o motorista.' : `= ${moeda(valor)} do valor fechado com o motorista`
}

// Selo "Contratado" / "Não contratado". Usado no cartão e no modal da carga.
export function SeloContratado({ contratado, compacto = false }) {
  const sim = contratado === true
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold ${compacto ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} ${
        // emerald-100 e amber-200 são redefinidos nos dois temas (index.css): escuros no claro, claros no escuro.
        sim ? 'bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/40' : 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/40'
      }`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${sim ? 'bg-emerald-300' : 'bg-amber-300'}`} />
      {sim ? 'Contratado' : 'Não contratado'}
    </span>
  )
}
