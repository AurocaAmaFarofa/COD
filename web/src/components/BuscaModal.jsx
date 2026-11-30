import { useEffect, useMemo, useState } from 'react'
import ModalBase from './ModalBase.jsx'

// Remove acentos e diferença de maiúsculas, para a busca achar "Sao" e "São".
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const soDigitos = (texto) => String(texto ?? '').replace(/\D/g, '')

// Tela de pesquisa com lista rolável: clique no item para selecionar.
// Duas formas de uso:
//  - itens + textos(item): filtra na tela uma lista já carregada (clientes, motoristas);
//  - carregar(termo, signal): pergunta ao servidor a cada digitação (cidades).
export default function BuscaModal({
  titulo,
  subtitulo,
  placeholder = 'Digite para pesquisar',
  vazio = 'Nenhum resultado encontrado.',
  minimo = 0,
  itens,
  textos,
  carregar,
  principal,
  detalhe,
  onSelecionar,
  onFechar,
}) {
  const [termo, setTermo] = useState('')
  const [remotos, setRemotos] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  const locais = useMemo(() => {
    if (!itens) return []
    const busca = normalizar(termo.trim())
    const buscaDigitos = soDigitos(termo)
    return itens.filter((item) =>
      textos(item).some((valor) =>
        normalizar(valor).includes(busca) || (buscaDigitos.length >= 3 && soDigitos(valor).includes(buscaDigitos)),
      ),
    )
  }, [itens, textos, termo])

  const remoto = Boolean(carregar)
  const termoCurto = remoto && termo.trim().length < minimo

  // Espera o usuário parar de digitar (300 ms) e cancela o pedido anterior.
  useEffect(() => {
    if (!remoto || termoCurto) return undefined
    const controle = new AbortController()
    const espera = setTimeout(async () => {
      setCarregando(true)
      setErro('')
      try {
        setRemotos(await carregar(termo.trim(), controle.signal))
      } catch (error) {
        if (error.name !== 'AbortError') setErro(error.message || 'Não foi possível pesquisar.')
      } finally {
        if (!controle.signal.aborted) setCarregando(false)
      }
    }, 300)
    return () => {
      clearTimeout(espera)
      controle.abort()
    }
  }, [remoto, termoCurto, carregar, termo])

  const resultados = remoto ? (termoCurto ? [] : remotos) : locais

  let mensagem = ''
  if (erro) mensagem = erro
  else if (termoCurto) mensagem = `Digite ao menos ${minimo} letras.`
  else if (carregando && !resultados.length) mensagem = 'Pesquisando...'
  else if (!resultados.length) mensagem = vazio

  return (
    <ModalBase title={titulo} subtitle={subtitulo} onClose={onFechar}>
      <input
        autoFocus
        type="search"
        value={termo}
        onChange={(event) => setTermo(event.target.value)}
        placeholder={placeholder}
        aria-label={titulo}
        className="w-full rounded-xl border border-white/15 bg-[var(--campo)] px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-300/30"
      />
      <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto" aria-busy={carregando}>
        {!termoCurto && !erro && resultados.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelecionar(item)}
              className="w-full cursor-pointer rounded-xl border border-white/10 px-4 py-3 text-left text-sm text-white transition hover:bg-white/10"
            >
              <span className="block font-semibold">{principal(item)}</span>
              {detalhe && <span className="block text-xs text-rtc-mist/70">{detalhe(item)}</span>}
            </button>
          </li>
        ))}
        {mensagem && (
          <li role={erro ? 'alert' : undefined} className={`py-6 text-center text-sm ${erro ? 'text-rose-300' : 'text-rtc-mist/70'}`}>
            {mensagem}
          </li>
        )}
      </ul>
    </ModalBase>
  )
}
