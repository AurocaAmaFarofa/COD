import { MODULOS } from '../config/modulos.js'
import { corDoModulo } from '../config/coresModulos.js'
import { carroceriasDaCarga, moeda, pesoDaCarga, pesoKg } from '../utils/formatadores.js'

const dataCurta = (iso) => (iso ? iso.split('-').reverse().slice(0, 2).join('/') : '—')
const ordemModulo = (id) => MODULOS.findIndex((modulo) => modulo.id === id)

// Fila de todas as cargas em andamento para o Painel TV: na ordem do fluxo
// (Comercial → Documental) e, dentro do módulo, pelo dia do embarque.
export default function FilaCargasTV({ cargas, catalogos }) {
  const clientes = catalogos?.clientes ?? []
  const buscarCliente = (id) => clientes.find((item) => item.id === id)

  const fila = [...cargas].sort(
    (a, b) =>
      ordemModulo(a.modulo_atual) - ordemModulo(b.modulo_atual) ||
      String(a.dia_embarque).localeCompare(String(b.dia_embarque)) ||
      Number(a.id) - Number(b.id),
  )

  if (!fila.length) {
    return <p className="cartao rounded-3xl p-10 text-center text-xl text-rtc-mist/70">Nenhuma carga em andamento.</p>
  }

  return (
    <div className="cartao overflow-x-auto rounded-3xl">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="text-xs font-bold uppercase tracking-[0.12em] text-rtc-mist/70">
            <th scope="col" className="px-5 py-4">Carga</th>
            <th scope="col" className="px-5 py-4">Módulo</th>
            <th scope="col" className="px-5 py-4">Cliente</th>
            <th scope="col" className="px-5 py-4">Embarque → Destino</th>
            <th scope="col" className="px-5 py-4">Datas</th>
            <th scope="col" className="px-5 py-4">Mercadoria</th>
            <th scope="col" className="px-5 py-4 text-right">Frete bruto</th>
            <th scope="col" className="px-5 py-4">Motorista</th>
          </tr>
        </thead>
        <tbody>
          {fila.map((carga) => {
            const cliente = buscarCliente(carga.cliente_id)
            const destinatario = buscarCliente(carga.destinatario_id)
            const local = cliente?.locais.find((item) => item.id === carga.local_embarque_id)
            const modulo = MODULOS.find((item) => item.id === carga.modulo_atual)
            return (
              <tr key={carga.id} style={corDoModulo(carga.modulo_atual)} className="marca-modulo border-t border-white/10 align-top">
                <td className="px-5 py-4">
                  <span className="etiqueta-modulo rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums">#{carga.id}</span>
                </td>
                <td className="px-5 py-4">
                  <span className="texto-modulo text-base font-bold">{modulo?.nome ?? carga.modulo_atual}</span>
                </td>
                <td className="max-w-[16rem] px-5 py-4">
                  <p className="truncate text-base font-semibold text-white">{cliente?.nome ?? '—'}</p>
                </td>
                <td className="max-w-[22rem] px-5 py-4 text-sm">
                  <p className="truncate font-medium text-white">{local?.descricao ?? '—'}</p>
                  <p className="truncate text-rtc-mist/75">→ {destinatario?.nome ?? '—'}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums">
                  <p className="text-white">Embarque {dataCurta(carga.dia_embarque)}</p>
                  <p className="text-rtc-mist/75">Entrega até {dataCurta(carga.data_limite_entrega)}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-sm">
                  <p className="font-semibold text-white">{carga.mercadoria_nome || '—'}</p>
                  <p className="text-rtc-mist/75">{carga.tipo_carga} · {carroceriasDaCarga(carga)} · {pesoKg(pesoDaCarga(carga))}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums">
                  <p className="text-base font-bold text-white">{moeda(carga.frete_bruto)}</p>
                  <p className="text-xs text-rtc-mist/75">{carga.frete_empresa_tipo === 'por tonelada' ? `${moeda(carga.valor_tonelada)}/t` : 'Fechada'}</p>
                </td>
                {/* O motorista entra quando o módulo de Contratação for ligado. */}
                <td className="whitespace-nowrap px-5 py-4 text-sm italic text-rtc-mist/60">A definir</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
