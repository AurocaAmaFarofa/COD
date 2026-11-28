import { useState } from 'react'
import AuthLayout, { BotaoPrincipal, CampoAuth, Divisor, LinkAuth } from '../components/AuthLayout.jsx'
import GoogleButton from '../components/GoogleButton.jsx'
import { confirmarCodigoLogin, entrarComGoogle, entrarComSenha } from '../services/authService.js'

export default function LoginPage({ onLogin, onIrParaCadastro, erroInicial = '' }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(erroInicial)
  // Depois de um bloqueio por tentativas, o servidor pede um código enviado por e-mail (RF18).
  const [etapaCodigo, setEtapaCodigo] = useState(null) // { mensagem }
  const [codigo, setCodigo] = useState('')

  async function executar(acao) {
    setEnviando(true)
    setErro('')
    try {
      const resultado = await acao()
      if (resultado?.etapa === 'codigo') {
        setEtapaCodigo({ mensagem: resultado.mensagem })
        setCodigo('')
      } else if (resultado) {
        onLogin(resultado.usuario ?? resultado)
      }
    } catch (error) {
      setErro(error.message || 'Não foi possível entrar.')
    } finally {
      setEnviando(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    executar(() => entrarComSenha(email, senha))
  }

  function submitCodigo(event) {
    event.preventDefault()
    if (codigo.length !== 6) return setErro('Digite os 6 dígitos do código.')
    executar(() => confirmarCodigoLogin(email, senha, codigo))
  }

  function voltar() {
    setEtapaCodigo(null)
    setCodigo('')
    setSenha('')
    setErro('')
  }

  const comGoogle = (credential) => executar(() => entrarComGoogle(credential))

  if (etapaCodigo) {
    return (
      <AuthLayout
        titulo="Confirme que é você"
        subtitulo="Houve várias tentativas de senha erradas nesta conta."
        rodape={<LinkAuth onClick={voltar}>Voltar para o login</LinkAuth>}
      >
        <form onSubmit={submitCodigo} className="mt-7 space-y-4">
          <p className="text-sm text-slate-300">{etapaCodigo.mensagem}</p>
          <CampoAuth
            id="login-codigo"
            label="Código de 6 dígitos"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="000000"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
            disabled={enviando}
          />
          {erro && <p role="alert" className="text-sm text-rose-300">{erro}</p>}
          <BotaoPrincipal disabled={enviando || codigo.length !== 6}>{enviando ? 'Confirmando...' : 'Confirmar e entrar'}</BotaoPrincipal>
          <p className="text-center text-sm text-slate-400">
            Não chegou? Confira o spam ou{' '}
            <LinkAuth onClick={() => executar(() => entrarComSenha(email, senha))}>reenvie o código</LinkAuth>.
          </p>
        </form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      titulo="Gestão de cargas RTC"
      subtitulo="Entre para acompanhar as operações logísticas."
      rodape={<>Ainda não tem conta? <LinkAuth onClick={onIrParaCadastro}>Criar conta</LinkAuth></>}
    >
      <div className="mt-7">
        <GoogleButton onCredential={comGoogle} texto="signin_with" disabled={enviando} />
      </div>
      <Divisor />
      <form onSubmit={submit} className="space-y-4">
        <CampoAuth id="login-email" label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={enviando} />
        <CampoAuth id="login-senha" label="Senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} disabled={enviando} />
        {erro && <p role="alert" className="text-sm text-rose-300">{erro}</p>}
        <BotaoPrincipal disabled={enviando}>{enviando ? 'Entrando...' : 'Entrar'}</BotaoPrincipal>
      </form>
    </AuthLayout>
  )
}
