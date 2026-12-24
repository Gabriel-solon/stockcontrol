import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/cliente'
import type { Dashboard, Produto } from '../api/tipos'
import { Cabecalho, Erro, Nivel } from '../componentes/Basicos'
import { GraficoVendas } from '../componentes/GraficoVendas'
import { NovaMovimentacao } from '../componentes/NovaMovimentacao'
import { moeda, numero, plural } from '../formato'

function Variacao({ atual, anterior }: { atual: number; anterior: number }) {
  if (anterior <= 0) return <small>Sem base de comparação</small>
  const v = Math.round(((atual - anterior) / anterior) * 100)
  if (v === 0) return <small>Igual aos 30 dias anteriores</small>
  return <small><b data-subiu={v > 0}>{v > 0 ? '▲' : '▼'} {Math.abs(v)}%</b> sobre os 30 dias anteriores</small>
}

export function Painel() {
  const { data: d, error } = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/dashboard') })
  const [repor, setRepor] = useState<Produto>()

  return (
    <>
      <Cabecalho titulo="Painel"><Link className="botao" to="/vendas/nova">Nova venda</Link></Cabecalho>
      <Erro erro={error} />
      {d && (
        <div className="painel">
          <section className="repor" aria-labelledby="t-repor">
            <h2 id="t-repor">{d.estoqueBaixo.length ? `${plural(d.estoqueBaixo.length, 'produto', 'produtos')} para repor` : 'Nada para repor'}</h2>
            {d.estoqueBaixo.length === 0 && <p className="vazio">Todos os produtos estão acima do estoque mínimo.</p>}
            <ul>
              {d.estoqueBaixo.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <div><strong>{p.nome}</strong><small>{p.fornecedorNome ?? 'Sem fornecedor'}</small></div>
                  <Nivel produto={p} />
                  <button className="secundario" onClick={() => setRepor(p)} aria-label={`Registrar movimentação de ${p.nome}`}>Repor</button>
                </li>
              ))}
            </ul>
            {d.estoqueBaixo.length > 6 && <Link to="/produtos?baixo=1">Ver todos os {d.estoqueBaixo.length}</Link>}
          </section>

          <section className="faturamento" aria-labelledby="t-fat">
            <h2 id="t-fat">Vendas nos últimos 30 dias</h2>
            <dl className="numeros">
              <div className="principal"><dt>Faturamento</dt><dd>{moeda(d.atual.faturamento)}</dd><Variacao atual={d.atual.faturamento} anterior={d.anterior.faturamento} /></div>
              <div><dt>Lucro bruto</dt><dd>{moeda(d.atual.lucro)}</dd><Variacao atual={d.atual.lucro} anterior={d.anterior.lucro} /></div>
              <div><dt>Vendas</dt><dd>{numero(d.atual.vendas)}</dd><small>Ticket médio de {moeda(d.atual.ticketMedio)}</small></div>
              <div><dt>Estoque a preço de custo</dt><dd>{moeda(d.estoque.valorCusto)}</dd><small>{plural(d.estoque.unidades, 'unidade', 'unidades')} de {plural(d.estoque.produtos, 'produto', 'produtos')}</small></div>
            </dl>
            <GraficoVendas dias={d.vendasPorDia} />
          </section>

          <section className="top" aria-labelledby="t-top">
            <h2 id="t-top">Mais vendidos</h2>
            {d.maisVendidos.length === 0 && <p className="vazio">O ranking aparece depois da primeira venda.</p>}
            <ol>
              {d.maisVendidos.map((p) => (
                <li key={p.produtoId}>
                  <span>{p.nome}</span>
                  <span className="num">{plural(p.quantidade, 'unidade', 'unidades')}</span>
                  <i style={{ width: `${(100 * p.quantidade) / d.maisVendidos[0].quantidade}%` }} aria-hidden="true" />
                </li>
              ))}
            </ol>
            <Link to="/relatorios">Abrir relatório</Link>
          </section>
        </div>
      )}
      {repor && <NovaMovimentacao produtoInicial={repor} aoFechar={() => setRepor(undefined)} />}
    </>
  )
}
