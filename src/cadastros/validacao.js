// Validações e normalizações compartilhadas pelos cadastros e pelas cargas.
// Tudo é refeito no servidor (RN08): o que o front valida serve só para avisar mais cedo.

class ErroValidacao extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem)
    this.status = status
  }
}

function exigir(condicao, mensagem, status = 400) {
  if (!condicao) throw new ErroValidacao(mensagem, status)
}

const digitos = (valor) => String(valor ?? '').replace(/\D/g, '')

function texto(valor, max) {
  return typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ').slice(0, max) : ''
}

function idValido(valor) {
  return /^\d{1,18}$/.test(String(valor ?? '')) ? String(valor) : null
}

// Dígitos verificadores do CPF (módulo 11). Rejeita sequências repetidas (111.111.111-11).
function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  for (const tamanho of [9, 10]) {
    let soma = 0
    for (let i = 0; i < tamanho; i += 1) soma += Number(cpf[i]) * (tamanho + 1 - i)
    const digito = ((soma * 10) % 11) % 10
    if (digito !== Number(cpf[tamanho])) return false
  }
  return true
}

function cnpjValido(cnpj) {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  for (const tamanho of [12, 13]) {
    const lista = pesos.slice(13 - tamanho)
    const soma = lista.reduce((total, peso, i) => total + Number(cnpj[i]) * peso, 0)
    const resto = soma % 11
    const digito = resto < 2 ? 0 : 11 - resto
    if (digito !== Number(cnpj[tamanho])) return false
  }
  return true
}

function lerCpf(valor) {
  const cpf = digitos(valor)
  exigir(cpf, 'Informe o CPF.')
  exigir(cpfValido(cpf), 'CPF inválido.')
  return cpf
}

function lerCnpj(valor) {
  const cnpj = digitos(valor)
  exigir(cnpj, 'Informe o CNPJ.')
  exigir(cnpjValido(cnpj), 'CNPJ inválido.')
  return cnpj
}

// Telefone brasileiro com DDD: 10 dígitos (fixo) ou 11 (celular). Vazio = null.
function lerTelefone(valor, { obrigatorio = false } = {}) {
  const telefone = digitos(valor)
  if (!telefone) {
    exigir(!obrigatorio, 'Informe o telefone.')
    return null
  }
  exigir(/^\d{10,11}$/.test(telefone), `Telefone inválido: ${valor}. Use DDD + número.`)
  return telefone
}

function lerEmail(valor) {
  const email = texto(valor, 255).toLowerCase()
  if (!email) return null
  exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'E-mail do cliente inválido.')
  return email
}

// Placa antiga (ABC1234) ou Mercosul (ABC1D23). Guarda em maiúsculas, sem hífen.
function lerPlaca(valor, rotulo = 'placa') {
  const placa = String(valor ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  exigir(placa, `Informe a ${rotulo}.`)
  exigir(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa), `${rotulo[0].toUpperCase()}${rotulo.slice(1)} inválida: ${valor}.`)
  return placa
}

// Sem acentos e em minúsculas: "São Paulo" e "sao paulo" viram a mesma busca.
function normalizarBusca(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

module.exports = {
  ErroValidacao,
  exigir,
  digitos,
  texto,
  idValido,
  cpfValido,
  cnpjValido,
  lerCpf,
  lerCnpj,
  lerTelefone,
  lerEmail,
  lerPlaca,
  normalizarBusca,
}
