const nodemailer = require('nodemailer')

// Envio de e-mail por SMTP (RF17 e RF18).
// Variáveis no .env: SMTP_HOST, SMTP_PORT, SMTP_USUARIO, SMTP_SENHA, EMAIL_REMETENTE.
// Sem SMTP_HOST, fora de produção, o e-mail é só impresso no terminal (modo de teste).
// Em produção sem SMTP, o envio falha: nunca imprimimos códigos no log de produção.

const PRODUCAO = process.env.NODE_ENV === 'production'
const configurado = Boolean(process.env.SMTP_HOST)

let transporte = null
if (configurado) {
  const porta = Number(process.env.SMTP_PORT || 587)
  transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: porta,
    // 465 = conexão já criptografada; 587 = começa aberta e sobe para TLS (STARTTLS).
    secure: porta === 465,
    requireTLS: porta !== 465,
    auth: process.env.SMTP_USUARIO ? { user: process.env.SMTP_USUARIO, pass: process.env.SMTP_SENHA } : undefined,
    // Não espera para sempre um servidor de e-mail travado.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  })
}

// true quando há como entregar e-mails (SMTP de verdade ou modo de teste no terminal).
function emailDisponivel() {
  return configurado || !PRODUCAO
}

class EmailIndisponivel extends Error {}

// Escapa texto que vai dentro do HTML do e-mail.
function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

// Modelo único dos e-mails do sistema: título, parágrafos e um destaque (o código).
function montarHtml({ titulo, paragrafos, destaque }) {
  const corpo = paragrafos.map((p) => `<p style="margin:0 0 14px;line-height:1.5">${escapar(p)}</p>`).join('')
  const caixa = destaque
    ? `<p style="margin:20px 0;font-size:28px;font-weight:700;letter-spacing:6px;font-family:Consolas,monospace;background:#eef4fb;border-radius:10px;padding:14px 18px;text-align:center;color:#0b2540">${escapar(destaque)}</p>`
    : ''
  return `<!doctype html><html><body style="margin:0;background:#f3f6fa;font-family:Segoe UI,Arial,sans-serif;color:#1d2b3a">
<div style="max-width:480px;margin:32px auto;background:#fff;border-radius:14px;padding:28px">
<h1 style="margin:0 0 18px;font-size:20px;color:#0b2540">${escapar(titulo)}</h1>${corpo}${caixa}
<p style="margin:22px 0 0;font-size:12px;color:#6b7a8a">Gestão de cargas RTC · mensagem automática, não responda.</p>
</div></body></html>`
}

async function enviarEmail({ para, assunto, titulo, paragrafos, destaque }) {
  const texto = [titulo, '', ...paragrafos, ...(destaque ? ['', destaque] : [])].join('\n')

  if (!configurado) {
    if (PRODUCAO) throw new EmailIndisponivel('Envio de e-mail não configurado (SMTP_HOST).')
    console.log(`\n[e-mail de teste] Para: ${para}\nAssunto: ${assunto}\n${texto}\n`)
    return
  }

  await transporte.sendMail({
    from: process.env.EMAIL_REMETENTE || process.env.SMTP_USUARIO,
    to: para,
    subject: assunto,
    text: texto,
    html: montarHtml({ titulo, paragrafos, destaque }),
  })
}

// Confere usuário e senha do SMTP ao iniciar, para o erro aparecer logo no terminal.
async function testarConexao() {
  if (!configurado) {
    console.log(PRODUCAO
      ? '[e-mail] SMTP não configurado: códigos por e-mail desativados.'
      : '[e-mail] SMTP não configurado: e-mails serão impressos neste terminal (modo de teste).')
    return
  }
  try {
    await transporte.verify()
    console.log(`[e-mail] SMTP conectado em ${process.env.SMTP_HOST}.`)
  } catch (error) {
    console.error(`[e-mail] Falha ao conectar no SMTP: ${error.message}`)
  }
}

module.exports = { enviarEmail, emailDisponivel, testarConexao, EmailIndisponivel }
