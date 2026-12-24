import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/cliente'
import { PAGAMENTOS, type Pagina, type Venda, type VendaResumo } from '../api/tipos'
import { Cabecalho, Erro, Paginacao } from '../componentes/Basicos'
import { Confirmar } from '../componentes/Confirmar'
import { Janela } from '../componentes/Janela'
import { moeda, numero, quando } from '../formato'

export function Vendas() {
  const [filtro, setFiltro] = useState({ status: '', de: '', ate: '' })
  const [pagina, setPagina] = useState(0)
  const [aberta, setAberta] = useState<number>()
  const [cancelando, setCancelando] = useState<number>()
  const mudar = (parte: Partial<typeof filtro>) => { setFiltro({ ...filtro, ...parte }); setPagina(0) }

  const { data, error } = useQuery({
    queryKey: ['vendas', filtro, pagina],
    queryFn: () => api.get<Pagina<VendaResumo>>('/vendas', { ...filtro, pagina }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <Cabecalho titulo="Vendas"><Link className="botao" to="/vendas/nova">Nova venda</Link></Cabecalho>
      <div className="filtros">
        <select aria-label="Situação" value={filtro.status} onChange={(e) => mudar({ status: e.target.value })}>
          <option value="">Todas as vendas</option>
          <option value="CONCLUIDA">Concluídas</option>
          <option value="CANCELADA">Canceladas</option>
        </select>
        <label>De <input type="date" value={filtro.de} onChange={(e) => mudar({ de: e.target.value })} /></label>
        <label>até <input type="date" value={filtro.ate} onChange={(e) => mudar({ ate: e.target.value })} /></label>
      </div>
      <Erro erro={error} />
      {data?.itens.length === 0 && <p className="vazio">Nenhuma venda aqui. Mude os filtros ou registre uma nova venda.</p>}
      {data && data.itens.length > 0 && (
        <div className="rolagem">
          <table>
            <thead><tr><th>Venda</th><th>Data</th><th>Cliente</th><th>Pagamento</th><th className="num">Total</th><th><span className="oculto">Ações</span></th></tr></thead>
            <tbody>
              {data.itens.map((v) => (
                <tr key={v.id} data-cancelada={v.status === 'CANCELADA'}>
                  <td className="tab"><strong>nº {v.id}</strong>{v.status === 'CANCELADA' && <small>Cancelada</small>}</td>
                  <td className="tab">{quando(v.criadaEm)}</td>
                  <td>{v.clienteNome ?? 'Não informado'}</td>
                  <td>{PAGAMENTOS[v.formaPagamento]}</td>
                  <td className="num total">{moeda(v.total)}</td>
                  <td className="botoes"><button className="link" onClick={() => setAberta(v.id)} aria-label={`Ver venda ${v.id}`}>Ver venda</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Paginacao pagina={pagina} totalPaginas={data.totalPaginas} aoMudar={setPagina} />}
      {aberta && <Detalhe id={aberta} aoFechar={() => setAberta(undefined)} aoCancelar={() => { setCancelando(aberta); setAberta(undefined) }} />}
      {cancelando && (
        <Confirmar titulo={`Cancelar venda nº ${cancelando}`} acao="Cancelar venda" aviso="Venda cancelada. Os itens voltaram ao estoque."
          aoFechar={() => setCancelando(undefined)} executar={() => api.post(`/vendas/${cancelando}/cancelamento`)}>
          Os itens voltam ao estoque e a venda sai dos relatórios. Não dá para desfazer.
        </Confirmar>
      )}
    </>
  )
}

function Detalhe({ id, aoFechar, aoCancelar }: { id: number; aoFechar: () => void; aoCancelar: () => void }) {
  const { data: v, error } = useQuery({ queryKey: ['venda', id], queryFn: () => api.get<Venda>(`/vendas/${id}`) })
  return (
    <Janela titulo={`Venda nº ${id}`} aoFechar={aoFechar}>
      <Erro erro={error} />
      {v && (
        <>
          <p>{quando(v.criadaEm)}, {PAGAMENTOS[v.formaPagamento]}, registrada por {v.usuarioNome}.{v.clienteNome && ` Cliente: ${v.clienteNome}.`}</p>
          {v.canceladaEm && <p className="erro">Cancelada em {quando(v.canceladaEm)}. Os itens voltaram ao estoque.</p>}
          <div className="rolagem">
            <table>
              <thead><tr><th>Item</th><th className="num">Qtd.</th><th className="num">Preço</th><th className="num">Subtotal</th></tr></thead>
              <tbody>
                {v.itens.map((i) => (
                  <tr key={i.produtoId}><td>{i.nome}<small>{i.sku}</small></td><td className="num">{numero(i.quantidade)}</td><td className="num">{moeda(i.precoUnitario)}</td><td className="num">{moeda(i.subtotal)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="conta">
            {v.desconto > 0 && <><div><dt>Subtotal</dt><dd>{moeda(v.subtotal)}</dd></div><div><dt>Desconto</dt><dd>−{moeda(v.desconto)}</dd></div></>}
            <div className="total"><dt>Total</dt><dd>{moeda(v.total)}</dd></div>
          </dl>
          {v.status === 'CONCLUIDA' && <footer><button type="button" className="secundario" onClick={aoCancelar}>Cancelar venda</button></footer>}
        </>
      )}
    </Janela>
  )
}
