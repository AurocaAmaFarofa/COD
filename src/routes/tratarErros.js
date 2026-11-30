const { ErroValidacao } = require('../cadastros/validacao')

// Mensagens para as violações de UNIQUE do banco (pedidos simultâneos que passaram
// pela checagem do código ao mesmo tempo caem aqui).
const DUPLICADOS = {
  clientes_cnpj_key: 'Já existe um cliente com este CNPJ.',
  motoristas_cpf_key: 'Já existe um motorista com este CPF.',
  proprietarios_codigo_key: 'Já existe um proprietário com este Código ATUA.',
  uq_mercadorias_nome: 'Já existe uma mercadoria com este nome.',
  veiculos_placa_cavalo_key: 'Já existe um veículo com esta placa de cavalo.',
  veiculos_motorista_id_key: 'Este motorista já está vinculado a outro veículo.',
  veiculo_carretas_placa_key: 'Esta placa de carreta já está em outro veículo.',
}

// Envolve um handler assíncrono: erro de validação vira 400/409 com a mensagem;
// o resto vai para o tratador geral do server.js (mensagem genérica, RN09).
function tratar(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res)
    } catch (error) {
      if (error instanceof ErroValidacao) return res.status(error.status).json({ erro: error.message })
      if (error.code === '23505' && DUPLICADOS[error.constraint]) {
        return res.status(409).json({ erro: DUPLICADOS[error.constraint] })
      }
      next(error)
    }
  }
}

module.exports = { tratar }
