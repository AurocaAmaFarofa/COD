import { useEffect, useState } from 'react'
import { CAMPOS_CARGA, STATUS_GR } from '../config/camposCarga.js'
import { dataHoraLocal } from '../utils/datas.js'
import { camposGrAusentes, camposGrVisiveis, podeEditarCamposDoModulo } from '../utils/regras.js'
import CampoCarga from './CampoCarga.jsx'

const CAMPOS = CAMPOS_CARGA.gr

function rascunhoInicial(carga) {
  return {
    cadastro_atua: carga.cadastro_atua ?? null,
    cadastro_atua_em: carga.cadastro_atua_em ? dataHoraLocal(new Date(carga.cadastro_atua_em)) : '',
    cadastro_apprtc: carga.cadastro_apprtc ?? null,
    cadastro_apprtc_em: carga.cadastro_apprtc_em ? dataHoraLocal(new Date(carga.cadastro_apprtc_em)) : '',
    // A carga chega ao GR aguardando os documentos.
    status_gr: carga.status_gr || STATUS_GR[0],
  }
}

// Área do Gerenciamento de Risco no modal da carga. Edita só com a carga no GR e usuário do GR.
export default function GrCarga({ carga, usuario, operacoes, notify, bloqueado, onMudou }) {
  const [draft, setDraft] = useState(() => rascunhoInicial(carga))
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [salvando, setSalvando] = useState(false)

  const editavel = podeEditarCamposDoModulo(usuario, carga, 'gr')
  const inicial = rascunhoInicial(carga)
  const mudou = CAMPOS.some(({ id }) => String(draft[id] ?? '') !== String(inicial[id] ?? ''))
  const emEdicao = editavel && mudou
  useEffect(() => {
    onMudou(emEdicao)
  }, [emEdicao, onMudou])
  const preenchido = Boolean(carga.status_gr)

  function alterarCampo(campo, valor) {
    setDraft((atual) => {
      const proximo = { ...atual, [campo]: valor ?? '' }
      // Marcou "Sim": já sugere a data e hora de agora (dá para ajustar). "Não" limpa.
      if (campo === 'cadastro_atua' || campo === 'cadastro_apprtc') {
        proximo[`${campo}_em`] = valor ? atual[`${campo}_em`] || dataHoraLocal(new Date()) : ''
      }
      return proximo
    })
    setFieldErrors((atual) => ({ ...atual, [campo]: '' }))
    setError('')
  }

  async function salvar() {
    const ausentes = camposGrAusentes(draft)
    if (ausentes.length) {
      setFieldErrors(Object.fromEntries(ausentes.map((campo) => [campo, 'Campo obrigatório.'])))
      setError('Preencha todos os campos do Gerenciamento de Risco.')
      return
    }
    // O campo trabalha com a hora local; a API recebe em UTC. Sem mudança, volta o valor gravado.
    const dados = Object.fromEntries(CAMPOS.map(({ id, type }) => {
      if (type !== 'datetime-local') return [id, draft[id]]
      if (!draft[id]) return [id, null]
      return [id, draft[id] === inicial[id] ? carga[id] : new Date(draft[id]).toISOString()]
    }))
    setSalvando(true)
    try {
      await operacoes.salvarGr(carga.id, dados, carga)
      notify('Gerenciamento de Risco salvo.')
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível salvar o Gerenciamento de Risco.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-white">Gerenciamento de Risco</h3>
          {(preenchido || carga.modulo_atual === 'gr') && <SeloGr status={carga.status_gr} />}
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] ${editavel ? 'bg-sky-300/15 text-sky-200' : 'bg-white/5 text-slate-400'}`}>
          {editavel ? 'Pode editar' : 'Somente leitura'}
        </span>
      </header>

      {carga.modulo_atual !== 'gr' && !preenchido ? (
        <p className="text-sm text-slate-400">Preenchida pelo GR quando a carga chegar nesse módulo.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {camposGrVisiveis(draft).map((field) => (
              // Cada cadastro começa uma linha, com a data e hora ao lado.
              <div key={field.id} className={field.id === 'status_gr' ? 'sm:col-span-2' : field.type === 'simnao' ? 'sm:col-start-1' : ''}>
                <CampoCarga
                  field={field}
                  value={draft[field.id]}
                  disabled={!editavel}
                  carga={carga}
                  error={fieldErrors[field.id]}
                  onChange={(value) => alterarCampo(field.id, value)}
                />
              </div>
            ))}
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-rose-950/50 px-3 py-2 text-sm text-rose-200">{error}</p>}
          {editavel && mudou && !bloqueado && (
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={salvar} disabled={salvando} className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-200 disabled:opacity-60">
                {salvando ? 'Salvando...' : 'Salvar GR'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

// emerald-100, amber-200, rose-200 e sky-200 acompanham o tema claro e escuro (index.css).
const CORES_STATUS = {
  'Aguardando documento': ['bg-amber-400/15 text-amber-200 ring-amber-300/40', 'bg-amber-300'],
  Aprovado: ['bg-emerald-400/15 text-emerald-100 ring-emerald-300/40', 'bg-emerald-300'],
  Reprovado: ['bg-rose-400/15 text-rose-200 ring-rose-300/40', 'bg-rose-300'],
  Liberado: ['bg-sky-400/15 text-sky-200 ring-sky-300/40', 'bg-sky-300'],
}

// Selo do status no GR. Usado no cartão e no modal da carga. Sem nada salvo: aguardando documento.
export function SeloGr({ status, compacto = false }) {
  const texto = status || STATUS_GR[0]
  const [selo, ponto] = CORES_STATUS[texto]
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold ring-1 ${compacto ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} ${selo}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${ponto}`} />
      {texto}
    </span>
  )
}
