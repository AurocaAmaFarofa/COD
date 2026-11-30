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

const vazio = (valor) => !String(valor ?? '').trim()
export const fretePorTonelada = (dados) => dados?.frete_empresa_tipo === 'por tonelada'

// Campos do Comercial que aparecem para esta carga, com obrigatoriedade e bloqueio já resolvidos
// conforme o tipo de frete (igual à regra do back-end, em src/routes/cargas.js).
export function camposVisiveis(dados) {
  const porTonelada = fretePorTonelada(dados)
  return CAMPOS_CARGA.comercial
    .filter((field) => field.id !== 'valor_tonelada' || porTonelada)
    .map((field) => {
      if (field.id === 'peso_kg') return { ...field, required: porTonelada }
      if (field.id === 'frete_bruto' && porTonelada) {
        return { ...field, required: false, readOnly: true, dica: 'Calculado: peso (kg) ÷ 1000 × R$ por tonelada' }
      }
      return field
    })
}

// Recalcula o frete bruto no "por tonelada". Na "fechada", limpa o R$ por tonelada.
export function aplicarFrete(dados) {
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

