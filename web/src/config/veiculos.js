// Igual a src/routes/cadastros.js (back-end) e ao CHECK da tabela veiculos (db/012).
export const TIPOS_CARROCERIA_VEICULO = [
  'Truck (sem carreta)',
  'Toco (sem carreta)',
  'Sider',
  'Graneleiro',
  'Grade Baixa',
  'Baú',
  'Baú Frigorífico',
  'Caçamba',
  'Prancha',
  'Porta-contêiner',
  'Tanque',
]

export const TIPOS_SEM_CARRETA = ['Truck (sem carreta)', 'Toco (sem carreta)']

export const MAX_CARRETAS = 3

// Carroceria montada no próprio chassi do Truck/Toco (igual a src/routes/cadastros.js e ao db/013).
export const CARROCERIAS_TRUCK = ['Baú', 'Baú Frigorífico', 'Sider', 'Graneleiro', 'Grade Baixa', 'Caçamba', 'Tanque']

// Carrocerias (sem Truck/Toco, que são tipos de veículo). Usadas no "Tipo de carroceria" da carga
// (várias por carga) e na Contratação. Igual a src/routes/cargas.js e ao db/014.
export const CARROCERIAS = ['Sider', 'Graneleiro', 'Grade Baixa', 'Baú', 'Baú Frigorífico', 'Caçamba', 'Prancha', 'Porta-contêiner', 'Tanque']

// Tipos de veículo da Contratação: Truck/Toco ou cavalo com 1, 2 ou 3 placas atrás.
export const TIPOS_VEICULO = ['Toco', 'Truck', 'Carreta', 'Bitrem', 'Tritrem', 'Rodotrem']
