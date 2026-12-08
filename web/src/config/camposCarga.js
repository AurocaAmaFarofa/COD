import { CAMPOS_OBRIGATORIOS_CARGA } from './camposObrigatoriosCarga.js'
import { CARROCERIAS, TIPOS_VEICULO } from './veiculos.js'

const comercial = [
  { id: 'cliente_id', label: 'Cliente', type: 'cliente', searchable: true },
  { id: 'local_embarque_id', label: 'Local de embarque', type: 'local' },
  {
    id: 'destinatario_id',
    label: 'Destinatário',
    type: 'cliente',
    searchable: true,
  },
  { id: 'mercadoria_id', label: 'Mercadoria', type: 'mercadoria', searchable: true },
  { id: 'dia_embarque', label: 'Dia do embarque', type: 'date' },
  {
    id: 'tolerancia_carregamento',
    label: 'Tolerância (data limite de carregamento)',
    type: 'date',
  },
  { id: 'data_limite_entrega', label: 'Data limite de entrega', type: 'date' },
  {
    id: 'tipo_carga',
    label: 'Tipo de carga',
    type: 'select',
    options: ['Paletizada', 'Sacaria', 'Big Bag'],
  },
  // Uma ou mais carrocerias aceitas para a carga.
  {
    id: 'tipo_carroceria',
    label: 'Tipo de carroceria',
    type: 'multiselect',
    options: CARROCERIAS,
  },
  {
    id: 'frete_empresa_tipo',
    label: 'Frete empresa',
    type: 'select',
    options: ['por tonelada', 'fechada'],
  },
  // Peso único: vale até o fim. Pesos diferentes: a Contratação informa o peso final.
  {
    id: 'peso_tipo',
    label: 'Definição do peso',
    type: 'select',
    options: ['peso único', 'pesos diferentes'],
  },
  { id: 'peso_kg', label: 'Peso da carga (kg)', type: 'number' },
  // Só aparece no frete "por tonelada" (ver camposVisiveis em utils/regras.js).
  { id: 'valor_tonelada', label: 'R$ por tonelada', type: 'currency' },
  { id: 'frete_bruto', label: 'Frete bruto', type: 'currency' },
  { id: 'frete_motorista', label: 'Frete motorista', type: 'currency' },
  {
    id: 'pedagio_tipo',
    label: 'Pedágio',
    type: 'select',
    options: ['incluso', '+ pedágio', 'sem pedágio'],
  },
  { id: 'valor_pedagio', label: 'Valor do pedágio', type: 'currency' },
  { id: 'rota', label: 'Rota', type: 'text' },
  {
    id: 'icms_tipo',
    label: 'ICMS',
    type: 'select',
    options: ['incluso', '+ ICMS'],
  },
  { id: 'aliquota_icms', label: 'Alíquota (%)', type: 'percent' },
  { id: 'taxa_descarga', label: 'Taxa de descarga', type: 'text' },
  { id: 'valor_descarga', label: 'Valor da descarga', type: 'currency' },
  {
    id: 'padrao_embarque',
    label: 'Padrão de embarque',
    type: 'textarea',
    readOnly: true,
  },
].map((field) => ({
  ...field,
  required: CAMPOS_OBRIGATORIOS_CARGA[field.id],
}))

// Contratação: todos obrigatórios. O peso final só aparece com "pesos diferentes" no Comercial
// (ver camposContratacaoVisiveis em utils/regras.js). Igual a src/routes/cargas.js.
const contratacao = [
  { id: 'contratado', label: 'Contratado?', type: 'simnao' },
  { id: 'valor_motorista', label: 'Valor fechado com o motorista', type: 'currency' },
  { id: 'motorista_id', label: 'Motorista', type: 'motorista', searchable: true },
  { id: 'peso_final', label: 'Peso final (kg)', type: 'number' },
  { id: 'tipo_veiculo', label: 'Tipo de veículo contratado', type: 'select', options: TIPOS_VEICULO },
  { id: 'carroceria_veiculo', label: 'Tipo da carroceria do veículo', type: 'select', options: CARROCERIAS },
  { id: 'forma_pagamento', label: 'Forma de pagamento', type: 'radio', options: ['REPOM', 'PIX', 'Outro'] },
  // Só aparece quando a forma de pagamento é "Outro".
  { id: 'forma_pagamento_outro', label: 'Qual forma de pagamento?', type: 'text' },
  // Percentual do valor fechado com o motorista; o valor em R$ aparece calculado.
  { id: 'percentual_adiantamento', label: 'Percentual de adiantamento (%)', type: 'percent' },
  { id: 'modelo_tag', label: 'Modelo TAG', type: 'text' },
]

// Gerenciamento de Risco. Igual a src/routes/cargas.js.
// A data e hora de cada cadastro só aparece quando ele é "Sim" (ver camposGrVisiveis).
export const STATUS_GR = ['Aguardando documento', 'Aprovado', 'Reprovado', 'Liberado']
const gr = [
  { id: 'cadastro_atua', label: 'Cadastro ATUA', type: 'simnao' },
  { id: 'cadastro_atua_em', label: 'Data e hora do cadastro ATUA', type: 'datetime-local' },
  { id: 'cadastro_apprtc', label: 'Cadastro AppRTC', type: 'simnao' },
  { id: 'cadastro_apprtc_em', label: 'Data e hora do cadastro AppRTC', type: 'datetime-local' },
  { id: 'status_gr', label: 'Status da carga', type: 'radio', options: STATUS_GR },
]

export const CAMPOS_CARGA = {
  comercial,
  contratacao,
  gr,
}
