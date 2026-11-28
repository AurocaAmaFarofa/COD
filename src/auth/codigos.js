const crypto = require('crypto')
const db = require('../db')
const { enviarEmail } = require('../email/enviarEmail')

// Códigos de verificação por e-mail (RF17 e RF18): 6 dígitos, uso único, validade curta.
// No banco fica só o HMAC do código (ver db/006_verificacao_email.sql).

const VALIDADE_MINUTOS = 10
const MAX_TENTATIVAS = 5          // erros permitidos por código; depois é preciso pedir outro
const INTERVALO_REENVIO_S = 60    // espera mínima entre dois envios para o mesmo e-mail
const MAX_ENVIOS_HORA = 5         // limita quanto e-mail alguém consegue disparar

// Textos de cada tipo de código. "finalidade" também entra no HMAC: um código pedido
// para uma coisa não serve para outra.
const MODELOS = {
  login_bloqueado: {
    assunto: 'Código para entrar no Kanban RTC',
    titulo: 'Confirme que é você',
    paragrafos: (nome) => [
      `Olá, ${nome}.`,
      'Sua conta foi bloqueada temporariamente por várias tentativas de senha erradas. Para entrar de novo, use o código abaixo.',
      `Ele vale por ${VALIDADE_MINUTOS} minutos. Se não foi você que tentou entrar, troque sua senha e avise o administrador.`,
    ],
  },
  acao_sensivel: {
    assunto: 'Código para confirmar uma ação no Kanban RTC',
    titulo: 'Confirme a ação de administrador',
    paragrafos: (nome) => [
      `Olá, ${nome}.`,
      'Você pediu para alterar permissões ou contas de usuários. Para continuar, digite o código abaixo no site.',
      `Ele vale por ${VALIDADE_MINUTOS} minutos. Se não foi você, saia do sistema em todos os computadores e avise outro administrador.`,
    ],
  },
}

function hashCodigo({ email, finalidade, codigo }) {
  return crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`codigo-verificacao:${finalidade}:${email}:${codigo}`)
    .digest('hex')
}

function normalizarCodigo(codigo) {
  return typeof codigo === 'string' ? codigo.replace(/\D/g, '').slice(0, 6) : ''
}

// Gera e envia um código. Retorna { ok: true } ou { erro, esperaSegundos? }.
async function enviarCodigo({ email, nome, finalidade }) {
  const modelo = MODELOS[finalidade]
  if (!modelo) throw new Error(`Finalidade de código desconhecida: ${finalidade}`)

  const { rows } = await db.query(
    `SELECT COUNT(*) FILTER (WHERE criado_em > now() - interval '1 hour') AS na_hora,
            EXTRACT(EPOCH FROM now() - MAX(criado_em)) AS desde_ultimo
       FROM codigos_verificacao
      WHERE email = $1 AND finalidade = $2`,
    [email, finalidade],
  )
  const desdeUltimo = rows[0].desde_ultimo === null ? Infinity : Number(rows[0].desde_ultimo)
  if (desdeUltimo < INTERVALO_REENVIO_S) {
    return { erro: 'aguarde', esperaSegundos: Math.ceil(INTERVALO_REENVIO_S - desdeUltimo) }
  }
  if (Number(rows[0].na_hora) >= MAX_ENVIOS_HORA) return { erro: 'limite' }

  const codigo = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')

  // Só o código mais novo vale: os anteriores ainda abertos expiram agora.
  const id = await db.transacao(async (client) => {
    await client.query(
      `UPDATE codigos_verificacao SET expira_em = now()
        WHERE email = $1 AND finalidade = $2 AND usado_em IS NULL AND expira_em > now()`,
      [email, finalidade],
    )
    const inserido = await client.query(
      `INSERT INTO codigos_verificacao (email, finalidade, codigo_hash, expira_em)
       VALUES ($1, $2, $3, now() + make_interval(mins => $4))
       RETURNING id`,
      [email, finalidade, hashCodigo({ email, finalidade, codigo }), VALIDADE_MINUTOS],
    )
    return inserido.rows[0].id
  })

  try {
    await enviarEmail({
      para: email,
      assunto: modelo.assunto,
      titulo: modelo.titulo,
      paragrafos: modelo.paragrafos(nome || email),
      destaque: codigo,
    })
  } catch (error) {
    // Código que não chegou não pode ficar valendo.
    await db.query('UPDATE codigos_verificacao SET expira_em = now() WHERE id = $1', [id])
    console.error(`[e-mail] falha ao enviar código (${finalidade}):`, error.message)
    return { erro: 'envio' }
  }
  return { ok: true }
}

// Confere o código. Retorna true só uma vez por código (uso único).
async function conferirCodigo({ email, finalidade, codigo }) {
  const limpo = normalizarCodigo(codigo)
  if (limpo.length !== 6) return false

  return db.transacao(async (client) => {
    const { rows } = await client.query(
      `SELECT id, codigo_hash, tentativas FROM codigos_verificacao
        WHERE email = $1 AND finalidade = $2 AND usado_em IS NULL AND expira_em > now()
        ORDER BY criado_em DESC LIMIT 1
        FOR UPDATE`,
      [email, finalidade],
    )
    const registro = rows[0]
    if (!registro || registro.tentativas >= MAX_TENTATIVAS) return false

    const esperado = Buffer.from(registro.codigo_hash, 'hex')
    const recebido = Buffer.from(hashCodigo({ email, finalidade, codigo: limpo }), 'hex')
    if (!crypto.timingSafeEqual(esperado, recebido)) {
      await client.query('UPDATE codigos_verificacao SET tentativas = tentativas + 1 WHERE id = $1', [registro.id])
      return false
    }
    await client.query('UPDATE codigos_verificacao SET usado_em = now() WHERE id = $1', [registro.id])
    return true
  })
}

// true se há um código ainda não usado e dentro da validade.
async function temCodigoAtivo({ email, finalidade }) {
  const { rows } = await db.query(
    `SELECT 1 FROM codigos_verificacao
      WHERE email = $1 AND finalidade = $2 AND usado_em IS NULL AND expira_em > now()
        AND tentativas < $3
      LIMIT 1`,
    [email, finalidade, MAX_TENTATIVAS],
  )
  return rows.length > 0
}

// Mensagem para o usuário a partir do resultado de enviarCodigo.
function mensagemErroEnvio(resultado) {
  if (resultado.erro === 'aguarde') return `Aguarde ${resultado.esperaSegundos} segundos para pedir outro código.`
  if (resultado.erro === 'limite') return 'Muitos códigos pedidos. Tente de novo daqui a uma hora.'
  return 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos.'
}

// Apaga códigos vencidos há mais de um dia (rodado de hora em hora).
setInterval(() => {
  db.query("DELETE FROM codigos_verificacao WHERE expira_em < now() - interval '1 day'")
    .catch((error) => console.error('[codigos] limpeza falhou:', error.message))
}, 60 * 60 * 1000).unref()

module.exports = { enviarCodigo, conferirCodigo, temCodigoAtivo, mensagemErroEnvio, VALIDADE_MINUTOS }
