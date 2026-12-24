import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/cliente'
import { MOTIVOS, type Movimentacao, type Pagina, type Produto } from '../api/tipos'
import { Cabecalho, Erro, Paginacao } from '../componentes/Basicos'
import { EscolherProduto } from '../componentes/EscolherProduto'
import { NovaMovimentacao } from '../componentes/NovaMovimentacao'
import { numero, quando } from '../formato'

export function Movimentacoes() {
  const [produto, setProduto] = useState<Produto>()
  const [filtro, setFiltro] = useState({ tipo: '', de: '', ate: '' })
  const [pagina, setPagina] = useState(0)
  const [nova, setNova] = useState(false)
  const mudar = (parte: Partial<typeof filtro>) => { setFiltro({ ...filtro, ...parte }); setPagina(0) }

  const { data, error } = useQuery({
    queryKey: ['movimentacoes', produto?.id, filtro, pagina],
    queryFn: () => api.get<Pagina<Movimentacao>>('/movimentacoes', { produtoId: produto?.id, ...filtro, pagina }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <Cabecalho titulo="Movimentações"><button onClick={() => setNova(true)}>Registrar movimentação</button></Cabecalho>
      <div className="filtros">
        {produto
          ? <span className="etiqueta">{produto.nome}<button type="button" aria-label="Tirar filtro de produto" onClick={() => { setProduto(undefined); setPagina(0) }}>×</button></span>
          : <EscolherProduto rotulo="Filtrar por produto" aoEscolher={(p) => { setProduto(p); setPagina(0) }} />}
        <select aria-label="Tipo" value={filtro.tipo} onChange={(e) => mudar({ tipo: e.target.value })}>
          <option value="">Entradas e saídas</option>
          <option value="ENTRADA">Entradas</option>
          <option value="SAIDA">Saídas</option>
        </select>
        <label>De <input type="date" value={filtro.de} onChange={(e) => mudar({ de: e.target.value })} /></label>
        <label>até <input type="date" value={filtro.ate} onChange={(e) => mudar({ ate: e.target.value })} /></label>
      </div>
      <Erro erro={error} />
      {data?.itens.length === 0 && <p className="vazio">Nenhuma movimentação com esses filtros.</p>}
      {data && data.itens.length > 0 && (
        <div className="rolagem">
          <table>
            <thead><tr><th>Data</th><th>Produto</th><th>Motivo</th><th className="num">Quantidade</th><th className="num">Estoque depois</th><th>Quem registrou</th></tr></thead>
            <tbody>
              {data.itens.map((m) => (
                <tr key={m.id}>
                  <td className="tab">{quando(m.criadaEm)}</td>
                  <td><strong>{m.produtoNome}</strong><small>{m.produtoSku}</small></td>
                  <td>{MOTIVOS[m.motivo]}{m.vendaId && ` nº ${m.vendaId}`}{m.observacao && <small>{m.observacao}</small>}</td>
                  <td className="num mov" data-tipo={m.tipo}>{m.tipo === 'ENTRADA' ? '+' : '−'}{numero(m.quantidade)}</td>
                  <td className="num">{numero(m.saldoApos)}</td>
                  <td>{m.usuarioNome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Paginacao pagina={pagina} totalPaginas={data.totalPaginas} aoMudar={setPagina} />}
      {nova && <NovaMovimentacao aoFechar={() => setNova(false)} />}
    </>
  )
}
