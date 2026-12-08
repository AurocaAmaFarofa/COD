import { CAMPOS_CARGA } from '../config/camposCarga.js'
import { CAMPOS_OBRIGATORIOS_CARGA } from '../config/camposObrigatoriosCarga.js'
import { MODULOS } from '../config/modulos.js'

// Na carga, "Cliente" lista só remetentes e "Destinatário" só destinatários.
export function clientesDoCampo(clientes, campo) {
  return clientes.filter((cliente) => (campo === 'destinatario_id' ? cliente.destinatario : cliente.remetente))
}

export function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem)
}

export function usuarioPodeEditarModulo(usuario, modulo) {
  return Boolean(
    MODULOS.some((item) => item.id === modulo && item.habilitado) &&
      usuario?.modulos?.includes(modulo),
  )
}

export const vazio = (valor) => (Array.isArray(valor) ? !valor.length : !String(valor ?? '').trim())
export const fretePorTonelada = (dados) => dados?.frete_empresa_tipo === 'por tonelada'
export const pesosDiferentes = (carga) => carga?.peso_tipo === 'pesos diferentes'

// Campos do Comercial que aparecem para esta carga, com obrigatoriedade e bloqueio já resolvidos
// conforme o tipo de frete e o pedágio (igual à regra do back-end, em src/routes/cargas.js).
export function camposVisiveis(dados) {
  const porTonelada = fretePorTonelada(dados)
  const semPedagio = dados?.pedagio_tipo === 'sem pedágio'
  return CAMPOS_CARGA.comercial
    .filter((field) => field.id !== 'valor_tonelada' || porTonelada)
    .filter((field) => field.id !== 'valor_pedagio' || !semPedagio)
    .map((field) => {
      if (field.id === 'peso_kg') {
        const dica = pesosDiferentes(dados) ? 'Estimado: o peso final é informado na Contratação.' : undefined
        return { ...field, required: porTonelada, dica }
      }
      if (field.id === 'frete_bruto' && porTonelada) {
        return { ...field, required: false, readOnly: true, dica: 'Calculado: peso (kg) ÷ 1000 × R$ por tonelada' }
      }
      return field
    })
}

// Recalcula o frete bruto no "por tonelada". Na "fechada", limpa o R$ por tonelada.
// "Sem pedágio" limpa o valor do pedágio.
export function aplicarFrete(entrada) {
  const dados = entrada.pedagio_tipo === 'sem pedágio' ? { ...entrada, valor_pedagio: '' } : entrada
  if (!fretePorTonelada(dados)) return { ...dados, valor_tonelada: '' }
  const peso = Number(dados.peso_kg)
  const valor = Number(dados.valor_tonelada)
  const calculavel = !vazio(dados.peso_kg) && !vazio(dados.valor_tonelada) && peso > 0 && valor > 0
  return { ...dados, frete_bruto: calculavel ? Math.round((peso / 1000) * valor * 100) / 100 : '' }
}

export function camposObrigatoriosAusentes(dados) {
  return camposVisiveis(dados)
    .filter((field) => field.required && vazio(dados[field.id]))
    .map((field) => field.id)
}

// Valor do adiantamento em R$: percentual sobre o valor fechado com o motorista.
export function valorAdiantamento(dados) {
  const valor = Number(dados?.valor_motorista)
  const percentual = Number(dados?.percentual_adiantamento)
  if (vazio(dados?.valor_motorista) || vazio(dados?.percentual_adiantamento) || !Number.isFinite(valor * percentual)) return null
  return Math.round(valor * percentual) / 100
}

// Contratação: todos os campos são obrigatórios. "Peso final" só aparece quando o Comercial
// marcou "pesos diferentes"; "Qual forma de pagamento?", com a forma "Outro".
// Igual a src/routes/cargas.js.
export function camposContratacaoVisiveis(dados, carga) {
  return CAMPOS_CARGA.contratacao
    .filter((field) => field.id !== 'peso_final' || pesosDiferentes(carga))
    .filter((field) => field.id !== 'forma_pagamento_outro' || dados?.forma_pagamento === 'Outro')
    .map((field) => ({ ...field, required: true }))
}

export function camposContratacaoAusentes(dados, carga) {
  return camposContratacaoVisiveis(dados, carga)
    .filter((field) => (field.type === 'simnao' ? typeof dados[field.id] !== 'boolean' : vazio(dados[field.id])))
    .map((field) => field.id)
}

// GR: Sim/Não nos dois cadastros e o status. Data e hora só (e sempre) quando o cadastro é "Sim".
// Igual a src/routes/cargas.js.
export function camposGrVisiveis(dados) {
  return CAMPOS_CARGA.gr
    .filter((field) => field.type !== 'datetime-local' || dados?.[field.id.replace(/_em$/, '')] === true)
    .map((field) => ({ ...field, required: true }))
}

export function camposGrAusentes(dados) {
  return camposGrVisiveis(dados)
    .filter((field) => (field.type === 'simnao' ? typeof dados[field.id] !== 'boolean' : vazio(dados[field.id])))
    .map((field) => field.id)
}

// O que cada módulo exige para a carga avançar (igual a conferirSaida em src/routes/cargas.js).
// Contratação: salva, contratada e com o motorista com caminhão vinculado.
export function pendenciaParaAvancar(carga) {
  if (carga?.modulo_atual !== 'contratacao') return ''
  if (carga.contratado == null) return 'Preencha e salve a área da Contratação antes de avançar a carga.'
  if (carga.contratado !== true) return 'A carga só avança depois de contratada (Contratado? = Sim).'
  if (!carga.veiculo_id) return `O motorista ${carga.motorista_nome} não tem caminhão vinculado: vincule um caminhão a ele no cadastro antes de avançar a carga.`
  return ''
}

// Tipo de veículo e carroceria sugeridos pelo caminhão cadastrado do motorista.
export function sugestaoDoVeiculo(veiculo) {
  if (!veiculo) return {}
  if (veiculo.tipo_carroceria === 'Toco (sem carreta)') return { tipo_veiculo: 'Toco', carroceria_veiculo: veiculo.carroceria_truck || '' }
  if (veiculo.tipo_carroceria === 'Truck (sem carreta)') return { tipo_veiculo: 'Truck', carroceria_veiculo: veiculo.carroceria_truck || '' }
  const placas = veiculo.carretas ?? []
  const comDolly = placas.length === 3 && placas[1]?.tipo === 'dolly'
  const tipo = comDolly ? 'Rodotrem' : ['Carreta', 'Carreta', 'Bitrem', 'Tritrem'][placas.length]
  return { tipo_veiculo: tipo, carroceria_veiculo: veiculo.tipo_carroceria }
}

function validarCamposComerciais(dados) {
  const campoAusente = camposObrigatoriosAusentes(dados)[0]
  if (campoAusente) {
    const campo = CAMPOS_CARGA.comercial.find((item) => item.id === campoAusente)
    exigir(false, `Preencha o campo "${campo?.label ?? campoAusente}".`)
  }
}

export function validarCriacaoCarga(usuario, dados) {
  exigir(usuarioPodeEditarModulo(usuario, 'comercial'), 'Somente usuários do Comercial podem criar cargas.')
  validarCamposComerciais(dados)
}

// Só altera a carga se ela estiver no módulo do usuário, e só os campos desse módulo.
export function podeEditarCamposDoModulo(usuario, carga, modulo) {
  return carga?.modulo_atual === modulo && usuarioPodeEditarModulo(usuario, modulo)
}

export function validarEdicaoCarga(usuario, carga, dados) {
  for (const campo of Object.keys(dados)) {
    const moduloDono = Object.keys(CAMPOS_CARGA).find((modulo) =>
      CAMPOS_CARGA[modulo].some((item) => item.id === campo),
    )
    exigir(
      moduloDono && podeEditarCamposDoModulo(usuario, carga, moduloDono),
      `O campo "${campo}" não pode ser alterado por você enquanto a carga estiver neste módulo.`,
    )
  }
  if (Object.keys(dados).some((campo) => CAMPOS_OBRIGATORIOS_CARGA[campo] !== undefined)) {
    validarCamposComerciais({ ...carga, ...dados })
  }
}

export function validarGr(usuario, carga, dados) {
  exigir(podeEditarCamposDoModulo(usuario, carga, 'gr'), 'Os campos do GR só podem ser alterados com a carga no Gerenciamento de Risco, por usuários do GR.')
  const ausente = camposGrAusentes(dados)[0]
  if (ausente) {
    const campo = CAMPOS_CARGA.gr.find((item) => item.id === ausente)
    exigir(false, `Preencha o campo "${campo?.label ?? ausente}".`)
  }
}

export function validarContratacao(usuario, carga, dados) {
  exigir(podeEditarCamposDoModulo(usuario, carga, 'contratacao'), 'Os campos da Contratação só podem ser alterados com a carga na Contratação, por usuários da Contratação.')
  const ausente = camposContratacaoAusentes(dados, carga)[0]
  if (ausente) {
    const campo = CAMPOS_CARGA.contratacao.find((item) => item.id === ausente)
    exigir(false, `Preencha o campo "${campo?.label ?? ausente}".`)
  }
}

// RN02/RN03: o usuário só move a carga se ela estiver no módulo dele.
// RF04: o avanço segue a ordem dos módulos. RF12: devolução só da Contratação ao Comercial.
export function validarMovimento(usuario, carga, destino) {
  const ordem = MODULOS.filter((modulo) => modulo.habilitado).map((modulo) => modulo.id)
  const origem = carga.modulo_atual
  const indiceOrigem = ordem.indexOf(origem)
  const indiceDestino = ordem.indexOf(destino)

  exigir(indiceOrigem !== -1 && indiceDestino !== -1, 'Módulo inválido.')
  exigir(origem !== destino, 'A carga já está neste módulo.')
  exigir(usuarioPodeEditarModulo(usuario, origem), 'Esta carga está em um módulo que você não acessa.')

  const avanco = indiceDestino === indiceOrigem + 1
  const devolucao = origem === 'contratacao' && destino === 'comercial'
  exigir(avanco || devolucao, 'Movimento não permitido para esta carga.')
  if (avanco) exigir(!pendenciaParaAvancar(carga), pendenciaParaAvancar(carga))
}

export function validarCancelamento(usuario) {
  exigir(usuarioPodeEditarModulo(usuario, 'comercial'), 'Somente o Comercial pode cancelar cargas.')
}

export function validarCliente(dados, locais) {
  exigir(dados.nome?.trim(), 'Informe o nome do cliente.')
  exigir(dados.cnpj?.trim(), 'Informe o CNPJ do cliente.')
  exigir(dados.remetente || dados.destinatario, 'Marque se o cliente é remetente, destinatário ou os dois.')
  exigir((locais ?? []).every((local) => local.cidade_id), 'Escolha a cidade de todos os locais pela pesquisa.')
  if (dados.remetente) {
    exigir(Array.isArray(locais) && locais.some((local) => local.nome?.trim()), 'Cadastre ao menos um local de embarque para clientes remetentes.')
  }
}

