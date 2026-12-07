// Obrigatórios fixos. Os que dependem do tipo de frete ficam em utils/regras.js:
// - "Peso da carga (kg)" é obrigatório só no frete "por tonelada";
// - "R$ por tonelada" só aparece (e é obrigatório) no frete "por tonelada";
// - "Frete bruto" é digitado na "fechada" e calculado no "por tonelada".
export const CAMPOS_OBRIGATORIOS_CARGA = {
  cliente_id: true,
  local_embarque_id: true,
  destinatario_id: true,
  mercadoria_id: true,
  dia_embarque: true,
  tolerancia_carregamento: false,
  data_limite_entrega: true,
  tipo_carga: true,
  tipo_carroceria: true,
  frete_empresa_tipo: true,
  peso_tipo: true,
  peso_kg: false,
  valor_tonelada: true,
  frete_bruto: true,
  frete_motorista: true,
  pedagio_tipo: true,
  valor_pedagio: false,
  rota: false,
  icms_tipo: true,
  aliquota_icms: true,
  taxa_descarga: false,
  valor_descarga: true,
  padrao_embarque: false,
}
