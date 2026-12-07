import { mascaraPlaca } from '../utils/mascaras.js'
import { clientesDoCampo } from '../utils/regras.js'

// Campo sem permissão: mesmo fundo de um campo editável, com texto mais apagado e sem borda.
// Assim o usuário vê que a informação existe, mas não pode alterá-la (RF02).
const classeBase =
  'mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition'
const classeEditavel = `${classeBase} border-white/15 bg-[var(--campo)] text-white focus:border-sky-300 focus:ring-2 focus:ring-sky-300/30`
const classeBloqueada = `${classeBase} border-transparent bg-[var(--campo)] text-white/45`

function SelectField({
  field,
  value,
  disabled,
  catalogos,
  carga,
  onChange,
  onSearch,
}) {
  let options = []
  if (field.type === 'cliente') {
    // Cliente: só remetentes. Destinatário: só quem está marcado como destinatário.
    options = clientesDoCampo(catalogos.clientes, field.id).map((cliente) => ({
      value: cliente.id,
      label: cliente.nome,
    }))
  } else if (field.type === 'local') {
    options = (
      catalogos.clientes.find((item) => item.id === carga.cliente_id)?.locais ??
      []
    ).map((local) => ({
      value: local.id,
      label: local.descricao,
    }))
  } else if (field.type === 'mercadoria') {
    options = (catalogos.mercadorias ?? []).map((item) => ({ value: item.id, label: item.nome }))
    // Carga antiga cuja mercadoria foi inativada: mantém o nome visível no campo.
    if (value && !options.some((option) => option.value === value) && carga.mercadoria_nome) {
      options.unshift({ value, label: carga.mercadoria_nome })
    }
  } else if (field.type === 'motorista') {
    // Com o caminhão vinculado aparece a placa; sem caminhão, "sem placas".
    options = (catalogos.motoristas ?? []).map((item) => ({
      value: item.id,
      label: `${item.nome} · ${item.veiculo ? mascaraPlaca(item.veiculo.placa_cavalo) : 'sem placas'}`,
    }))
    // Motorista inativado depois de contratado: mantém o nome visível no campo.
    if (value && !options.some((option) => option.value === value) && carga.motorista_nome) {
      options.unshift({ value, label: carga.motorista_nome })
    }
  } else if (field.type === 'select') {
    options = field.options.map((option) => ({ value: option, label: option }))
  }

  if (field.searchable === true) {
    return (
      <div className="flex items-center gap-2">
        <select
          id={field.id}
          value={value ?? ''}
          disabled={disabled}
          required={field.required}
          aria-invalid={Boolean(field.error)}
          aria-describedby={field.error ? `${field.id}-error` : undefined}
          onChange={(event) => onChange(event.target.value || null)}
          className={disabled ? classeBloqueada : classeEditavel}
        >
          <option value="">Selecione</option>
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-slate-900 text-white"
            >
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onSearch?.(field)}
          aria-label={`Pesquisar ${field.label}`}
          title={`Pesquisar ${field.label}`}
          className="inline-flex items-center justify-center rounded-md bg-blue-600 p-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || !onSearch}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </button>
      </div>
    )
  }

  return (
    <select
      id={field.id}
      value={value ?? ''}
      disabled={disabled}
      required={field.required}
      aria-invalid={Boolean(field.error)}
      aria-describedby={field.error ? `${field.id}-error` : undefined}
      onChange={(event) => onChange(event.target.value || null)}
      className={disabled ? classeBloqueada : classeEditavel}
    >
      <option value="">Selecione</option>
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          className="bg-slate-900 text-white"
        >
          {option.label}
        </option>
      ))}
    </select>
  )
}

const formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// Número (ou texto numérico) -> "R$ 1.234,56"; vazio continua vazio.
function formatarMoedaCampo(valor) {
  if (valor === '' || valor == null || !Number.isFinite(Number(valor))) return ''
  return formatoMoeda.format(Number(valor))
}

// Texto digitado -> número em reais (centavos pelos dois últimos dígitos).
function lerMoedaCampo(texto) {
  const digitos = String(texto).replace(/\D/g, '').slice(0, 13)
  return digitos ? Number(digitos) / 100 : ''
}

// Opções lado a lado, como botões. Várias marcadas (multiselect) ou uma só (radio, simnao).
function GrupoOpcoes({ field, value, disabled, error, onChange }) {
  const opcoes =
    field.type === 'simnao'
      ? [{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Não' }]
      : field.options.map((opcao) => ({ valor: opcao, rotulo: opcao }))
  const multipla = field.type === 'multiselect'
  const marcados = multipla ? (Array.isArray(value) ? value : []) : [value]

  function alternar(valor) {
    if (!multipla) return onChange(valor)
    const proximos = marcados.includes(valor) ? marcados.filter((item) => item !== valor) : [...marcados, valor]
    // Mantém a ordem da lista de opções.
    onChange(field.options.filter((opcao) => proximos.includes(opcao)))
  }

  return (
    <div
      role={multipla ? 'group' : 'radiogroup'}
      aria-labelledby={`${field.id}-rotulo`}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${field.id}-error` : undefined}
      className="mt-1.5 flex flex-wrap gap-2"
    >
      {opcoes.map(({ valor, rotulo }) => {
        const ativo = marcados.includes(valor)
        return (
          <button
            key={String(valor)}
            type="button"
            role={multipla ? 'checkbox' : 'radio'}
            aria-checked={ativo}
            disabled={disabled}
            onClick={() => alternar(valor)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              ativo
                ? 'border-sky-300 bg-sky-300/15 font-semibold text-sky-200'
                : 'border-white/15 bg-[var(--campo)] text-white/80 hover:border-white/30'
            } ${disabled ? 'cursor-not-allowed opacity-50 hover:border-white/15' : 'cursor-pointer'}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-4 place-items-center border ${multipla ? 'rounded' : 'rounded-full'} ${
                ativo ? 'border-sky-300 bg-sky-300 text-slate-950' : 'border-white/30'
              }`}
            >
              {ativo && (multipla ? (
                <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" className="size-3"><path d="m2.5 6 2.5 2.5 4.5-5" /></svg>
              ) : (
                <span className="size-1.5 rounded-full bg-slate-950" />
              ))}
            </span>
            {rotulo}
          </button>
        )
      })}
    </div>
  )
}

export default function CampoCarga({
  field,
  value,
  disabled,
  catalogos,
  carga,
  onChange,
  onSearch,
  error,
}) {
  const controlDisabled =
    disabled || field.readOnly || (field.type === 'local' && !carga.cliente_id)
  const controlClass = controlDisabled ? classeBloqueada : classeEditavel

  // Grupo de opções: não fica dentro de <label> (clicar no rótulo marcaria a primeira opção).
  if (['multiselect', 'radio', 'simnao'].includes(field.type)) {
    return (
      <div className="block text-sm font-semibold text-rtc-mist">
        <span id={`${field.id}-rotulo`}>
          {field.label}
          {field.required && <span className="ml-1 text-sky-300">*</span>}
        </span>
        <GrupoOpcoes field={field} value={value} disabled={controlDisabled} error={error} onChange={onChange} />
        {field.dica && <span className="mt-1 block text-xs font-normal text-rtc-mist/70">{field.dica}</span>}
        {error && (
          <span id={`${field.id}-error`} role="alert" className="mt-1 block text-xs text-rose-300">
            {error}
          </span>
        )}
      </div>
    )
  }

  const control =
    ['cliente', 'local', 'mercadoria', 'motorista'].includes(field.type) || field.type === 'select' ? (
      <SelectField
        field={{ ...field, error }}
        value={value}
        disabled={controlDisabled}
        catalogos={catalogos}
        carga={carga}
        onChange={onChange}
        onSearch={onSearch}
      />
    ) : field.type === 'textarea' ? (
      <textarea
        id={field.id}
        value={value ?? ''}
        disabled={controlDisabled}
        required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${field.id}-error` : undefined}
        rows="3"
        onChange={(event) => onChange(event.target.value)}
        className={controlClass}
      />
    ) : field.type === 'currency' ? (
      // Valor em R$ com centavos: digita só números e os dois últimos são os centavos
      // ("15050" vira "R$ 150,50"). O valor guardado continua sendo um número.
      <input
        id={field.id}
        type="text"
        inputMode="numeric"
        value={formatarMoedaCampo(value)}
        placeholder="R$ 0,00"
        disabled={controlDisabled}
        required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${field.id}-error` : undefined}
        onChange={(event) => onChange(lerMoedaCampo(event.target.value))}
        className={`${controlClass} tabular-nums`}
      />
    ) : (
      <input
        id={field.id}
        type={field.type === 'percent' ? 'number' : field.type}
        value={value ?? ''}
        disabled={controlDisabled}
        required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${field.id}-error` : undefined}
        min={['number', 'percent'].includes(field.type) ? '0' : undefined}
        max={field.type === 'percent' ? '100' : undefined}
        step={field.type === 'percent' || field.id === 'aliquota_icms' ? '0.01' : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={controlClass}
      />
    )

  return (
    <label className="block text-sm font-semibold text-rtc-mist">
      {field.label}
      {field.required && <span className="ml-1 text-sky-300">*</span>}
      {control}
      {field.dica && <span className="mt-1 block text-xs font-normal text-rtc-mist/70">{field.dica}</span>}
      {error && (
        <span
          id={`${field.id}-error`}
          role="alert"
          className="mt-1 block text-xs text-rose-300"
        >
          {error}
        </span>
      )}
    </label>
  )
}
