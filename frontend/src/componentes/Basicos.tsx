import type { ReactNode } from 'react'
import { ErroApi } from '../api/cliente'
import type { Produto } from '../api/tipos'
import { numero } from '../formato'

export function Cabecalho({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="cabecalho">
      <h1>{titulo}</h1>
      {children && <div className="acoes">{children}</div>}
    </header>
  )
}

export function Erro({ erro }: { erro: unknown }) {
  if (!erro) return null
  return <p className="erro" role="alert">{erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.'}</p>
}

export function Campo({ rotulo, nome, erro, ajuda, children }: {
  rotulo: string; nome?: string; erro?: unknown; ajuda?: string; children: ReactNode
}) {
  const mensagem = nome && erro instanceof ErroApi ? erro.campos[nome] : undefined
  return (
    <label className="campo" data-erro={mensagem !== undefined}>
      <span>{rotulo}</span>
      {children}
      {mensagem ? <small className="erro-campo">{mensagem}</small> : ajuda && <small>{ajuda}</small>}
    </label>
  )
}

export function Paginacao({ pagina, totalPaginas, aoMudar }: { pagina: number; totalPaginas: number; aoMudar: (p: number) => void }) {
  if (totalPaginas <= 1) return null
  return (
    <nav className="paginacao" aria-label="Páginas">
      <button className="secundario" disabled={pagina === 0} onClick={() => aoMudar(pagina - 1)}>Anterior</button>
      <span>Página {pagina + 1} de {totalPaginas}</span>
      <button className="secundario" disabled={pagina + 1 >= totalPaginas} onClick={() => aoMudar(pagina + 1)}>Próxima</button>
    </nav>
  )
}

/** Barra do estoque com um traço no mínimo. A escala vai até 3 vezes o mínimo. */
export function Nivel({ produto: p }: { produto: Pick<Produto, 'estoqueAtual' | 'estoqueMinimo' | 'situacao'> }) {
  const escala = Math.max(p.estoqueMinimo * 3, 1)
  const largura = p.estoqueMinimo === 0 ? (p.estoqueAtual > 0 ? 100 : 0) : Math.min(100, (p.estoqueAtual / escala) * 100)
  const texto = { NORMAL: 'Normal', BAIXO: 'Estoque baixo', ZERADO: 'Sem estoque' }[p.situacao]
  return (
    <div className="nivel" data-situacao={p.situacao}>
      <div className="nivel-texto">
        <strong>{numero(p.estoqueAtual)}</strong>
        <span>mín. {numero(p.estoqueMinimo)}</span>
        {p.situacao !== 'NORMAL' && <em>{texto}</em>}
      </div>
      <div className="nivel-barra" aria-hidden="true">
        <i style={{ width: `${largura}%` }} />
        {p.estoqueMinimo > 0 && <b style={{ left: `${100 / 3}%` }} />}
      </div>
    </div>
  )
}
