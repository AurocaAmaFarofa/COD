// Ícones de linha no estilo Lucide (traço 2, cantos arredondados), desenhados direto no SVG.
// O item ativo ganha um preenchimento suave (duotone) nas formas principais.
function NavIcon({ name, active }) {
  const common = {
    'aria-hidden': true,
    className: 'size-[22px] shrink-0 transition-transform duration-300 group-hover:scale-110',
    fill: 'none',
    viewBox: '0 0 24 24',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
  const preenchimento = { fill: 'currentColor', fillOpacity: active ? 0.18 : 0 }

  // Quadro com três colunas de alturas diferentes.
  if (name === 'kanban') {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="4" {...preenchimento} />
        <path d="M8 7.5v8" />
        <path d="M12 7.5v4" />
        <path d="M16 7.5v6" />
      </svg>
    )
  }
  // Gráfico de colunas crescentes.
  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
        <rect x="7" y="13" width="3" height="4" rx="1" {...preenchimento} />
        <rect x="12" y="9" width="3" height="8" rx="1" {...preenchimento} />
        <rect x="17" y="5" width="3" height="12" rx="1" {...preenchimento} />
      </svg>
    )
  }
  // Escudo com check.
  if (name === 'admin') {
    return (
      <svg {...common}>
        <path
          d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
          {...preenchimento}
        />
        <path d="m9 12 2 2 4-4" />
      </svg>
    )
  }
  // Cadastros: ficha de contato (clientes, motoristas, caminhões).
  return (
    <svg {...common}>
      <rect x="3" y="4" width="18" height="17" rx="3" {...preenchimento} />
      <path d="M8 2v3M16 2v3" />
      <circle cx="12" cy="11" r="3" />
      <path d="M17 18a5 5 0 0 0-10 0" />
    </svg>
  )
}

export default function NavItem({ label, icon, active, onClick }) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      title={label}
      className={`group relative flex h-11 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-2xl px-2.5 text-left text-sm font-semibold transition-all duration-300 hover:bg-white/10 ${
        active
          ? 'bg-gradient-to-r from-rtc-blue to-rtc-blue/60 text-white shadow-lg shadow-rtc-navy/40'
          : 'text-rtc-mist/80 hover:text-white'
      }`}
    >
      <NavIcon name={icon} active={active} />
      <span className="max-md:hidden whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover/sidebar:opacity-100">
        {label}
      </span>
    </button>
  )
}
