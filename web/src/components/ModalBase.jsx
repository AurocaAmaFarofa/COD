// "acoes": botões extras no cabeçalho, antes do fechar.
// "lateral": painel ao lado do modal (ex.: histórico da carga). Fica na mesma linha e com a mesma altura.
export default function ModalBase({ title, subtitle, onClose, children, wide = false, acoes = null, lateral = null }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6">
      <div className={`flex max-h-[92vh] w-full items-stretch justify-center ${wide ? 'max-w-[calc(64rem+24.75rem)]' : 'max-w-[calc(42rem+24.75rem)]'}`}>
        <section className={`cartao-forte flex max-h-[92vh] w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900/95 text-white shadow-2xl shadow-black/50 ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
          <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <h2 className="text-xl font-bold">{title}</h2>
              {subtitle && <p className="mt-1 text-sm text-rtc-mist/70">{subtitle}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {acoes}
              <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full bg-white/10 text-xl leading-none text-rtc-mist transition hover:bg-white/20 hover:text-white">×</button>
            </div>
          </header>
          <div className="overflow-y-auto px-5 py-5 sm:px-7">{children}</div>
        </section>
        {lateral}
      </div>
    </div>
  )
}
