import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useId, useState } from 'react'
import { api } from '../api/cliente'
import type { Pagina, Produto } from '../api/tipos'
import { moeda, numero } from '../formato'

export function useAtraso<T>(valor: T, ms = 250) {
  const [atrasado, setAtrasado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return atrasado
}

/** Busca por nome ou código com lista de sugestões, navegável pelo teclado. */
export function EscolherProduto({ aoEscolher, rotulo, autoFocus }: { aoEscolher: (p: Produto) => void; rotulo: string; autoFocus?: boolean }) {
  const [texto, setTexto] = useState('')
  const [aberta, setAberta] = useState(false)
  const [marcado, setMarcado] = useState(0)
  const lista = useId()
  const busca = useAtraso(texto)
  const { data } = useQuery({
    queryKey: ['produtos', 'escolha', busca],
    queryFn: () => api.get<Pagina<Produto>>('/produtos', { busca, tamanho: 8 }),
    placeholderData: keepPreviousData,
    enabled: aberta,
  })
  const opcoes = data?.itens ?? []

  function escolher(p: Produto) {
    aoEscolher(p)
    setTexto('')
    setMarcado(0)
    setAberta(false)
  }

  return (
    <div className="escolha">
      <input
        role="combobox" aria-label={rotulo} aria-expanded={aberta} aria-controls={lista} aria-autocomplete="list"
        aria-activedescendant={aberta && opcoes[marcado] ? `${lista}-${opcoes[marcado].id}` : undefined}
        placeholder={rotulo} autoComplete="off" autoFocus={autoFocus} value={texto}
        onChange={(e) => { setTexto(e.target.value); setMarcado(0); setAberta(true) }}
        onClick={() => setAberta(true)}
        onBlur={() => setAberta(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAberta(true); setMarcado((m) => Math.min(m + 1, opcoes.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setMarcado((m) => Math.max(m - 1, 0)) }
          else if (e.key === 'Escape' && aberta) { e.preventDefault(); e.stopPropagation(); setAberta(false) }
          else if (e.key === 'Enter') {
            e.preventDefault()
            // espera a busca do texto digitado para não escolher um resultado antigo
            if (aberta && busca === texto && opcoes[marcado]) escolher(opcoes[marcado])
          }
        }}
      />
      {aberta && (
        <ul role="listbox" id={lista} aria-label="Produtos encontrados">
          {opcoes.map((p, i) => (
            <li key={p.id} id={`${lista}-${p.id}`} role="option" aria-selected={i === marcado}
              onPointerDown={(e) => { e.preventDefault(); escolher(p) }} onPointerEnter={() => setMarcado(i)}>
              <span><strong>{p.nome}</strong><small>{p.sku}</small></span>
              <span className="num">{moeda(p.precoVenda)}<small>{p.estoqueAtual === 0 ? 'Sem estoque' : `${numero(p.estoqueAtual)} em estoque`}</small></span>
            </li>
          ))}
          {data && opcoes.length === 0 && <li className="vazio">Nenhum produto com “{busca}”.</li>}
        </ul>
      )}
    </div>
  )
}
