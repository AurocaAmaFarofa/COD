// Máscaras de digitação. O back-end guarda só os dígitos e valida tudo de novo.

const digitos = (valor, max) => String(valor ?? '').replace(/\D/g, '').slice(0, max)

export function mascaraCpf(valor) {
  return digitos(valor, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2')
}

export function mascaraCnpj(valor) {
  return digitos(valor, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

// (69) 3222-1234 ou (69) 99999-1234
export function mascaraTelefone(valor) {
  const d = digitos(valor, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

// Placa antiga (ABC-1234) ou Mercosul (ABC1D23), sempre em maiúsculas.
export function mascaraPlaca(valor) {
  const limpo = String(valor ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
  return /^[A-Z]{3}\d{4}$/.test(limpo) ? `${limpo.slice(0, 3)}-${limpo.slice(3)}` : limpo
}

// Nomes de cliente, motorista e proprietário: sempre em maiúsculas.
export const maiusculas = (valor) => String(valor ?? '').toLocaleUpperCase('pt-BR')

export const placaValida = (valor) => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(String(valor ?? '').replace(/-/g, ''))
