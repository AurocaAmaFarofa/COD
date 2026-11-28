import { useEffect, useRef, useState } from 'react'
import { adminApi } from '../../services/adminService.js'
import ModalBase from '../ModalBase.jsx'

// Pede o código enviado ao e-mail do admin antes de uma ação sensível (RF17).
// Ao abrir, já manda o código. onConfirmado/onCancelar avisam quem abriu o modal.
export default function VerificacaoEmailModal({ onConfirmado, onCancelar }) {
  const [codigo, setCodigo] = useState('')
  const [email, setEmail] = useState('')
  const [aviso, setAviso] = useState('Enviando código...')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const enviouAoAbrir = useRef(false)
  const campoRef = useRef(null)

  async function enviar() {
    setEnviando(true)
    setErro('')
    try {
      const resposta = await adminApi.enviarCodigo()
      setEmail(resposta.email)
      setAviso(`Enviamos um código de 6 dígitos para ${resposta.email}. Ele vale por ${resposta.validadeMinutos} minutos.`)
      campoRef.current?.focus()
    } catch (error) {
      setAviso('')
      setErro(error.message || 'Não foi possível enviar o código.')
    } finally {
      setEnviando(false)
    }
  }

  useEffect(() => {
    // Em modo estrito o React monta duas vezes em dev; o ref evita mandar dois e-mails.
    if (enviouAoAbrir.current) return
    enviouAoAbrir.current = true
    enviar()
  }, [])

  async function confirmar(event) {
    event.preventDefault()
    if (codigo.length !== 6) return setErro('Digite os 6 dígitos do código.')
    setConfirmando(true)
    setErro('')
    try {
      await adminApi.confirmarCodigo(codigo)
      onConfirmado()
    } catch (error) {
      setErro(error.message || 'Código inválido.')
      setConfirmando(false)
    }
  }

  return (
    <ModalBase
      title="Confirme pelo e-mail"
      subtitle="Mudanças de acesso exigem um código enviado para o seu e-mail."
      onClose={onCancelar}
    >
      <form onSubmit={confirmar} className="space-y-4">
        {aviso && <p className="text-sm text-rtc-mist">{aviso}</p>}
        <label className="block text-sm text-rtc-mist">
          Código
          <input
            ref={campoRef}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={codigo}
            onChange={(event) => setCodigo(event.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[var(--campo)] px-3 py-3 text-center font-mono text-2xl tracking-[0.5em] text-white outline-none placeholder:text-slate-600 focus:border-sky-300"
          />
        </label>
        <p className="text-xs text-rtc-mist/70">
          Depois de confirmar, você pode fazer outras alterações por 10 minutos sem pedir outro código.
        </p>
        {erro && <p role="alert" className="text-sm text-rose-300">{erro}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={enviar}
            disabled={enviando}
            className="text-sm font-semibold text-sky-300 hover:text-sky-200 hover:underline disabled:opacity-50"
          >
            {enviando ? 'Enviando...' : email ? 'Reenviar código' : 'Tentar enviar de novo'}
          </button>
          <div className="flex gap-3">
            <button type="button" onClick={onCancelar} className="rounded-lg px-4 py-2 text-sm text-rtc-mist hover:bg-white/10">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={confirmando || codigo.length !== 6}
              className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-200 disabled:opacity-50"
            >
              {confirmando ? 'Confirmando...' : 'Confirmar'}
            </button>
          </div>
        </div>
      </form>
    </ModalBase>
  )
}
