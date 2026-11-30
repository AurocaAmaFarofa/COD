// Busca em listas: ignora acentos e maiúsculas ("sao" acha "SÃO") e, a partir de 3 dígitos,
// compara só os números (CPF, CNPJ, telefone e placa achados com ou sem pontuação).
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const soDigitos = (texto) => String(texto ?? '').replace(/\D/g, '')

export function filtrarPorTexto(itens, termo, textos) {
  const busca = normalizar(termo.trim())
  if (!busca) return itens
  const digitos = soDigitos(termo)
  return itens.filter((item) =>
    textos(item).some(
      (valor) => normalizar(valor).includes(busca) || (digitos.length >= 3 && soDigitos(valor).includes(digitos)),
    ),
  )
}
