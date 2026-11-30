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

  const control =
    ['cliente', 'local', 'mercadoria'].includes(field.type) || field.type === 'select' ? (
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
    ) : (
      <input
        id={field.id}
        type={field.type === 'currency' ? 'number' : field.type}
        value={value ?? ''}
        disabled={controlDisabled}
        required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${field.id}-error` : undefined}
        min={
          field.type === 'number' || field.type === 'currency' ? '0' : undefined
        }
        step={
          field.type === 'currency' || field.id === 'aliquota_icms'
            ? '0.01'
            : undefined
        }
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
