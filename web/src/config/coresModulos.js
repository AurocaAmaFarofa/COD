// Cor de cada módulo: aponta para as variáveis --modulo-* do index.css (tema claro e escuro).
// Uso: style={corDoModulo('comercial')} junto das classes coluna-modulo, etiqueta-modulo etc.
export const corDoModulo = (moduloId) => ({ '--cor': `var(--modulo-${moduloId})` })
