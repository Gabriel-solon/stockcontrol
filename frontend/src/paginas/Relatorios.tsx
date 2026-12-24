import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api, DEMO } from '../api/cliente'
import type { Relatorio } from '../api/tipos'
import { Cabecalho, Erro } from '../componentes/Basicos'
import { GraficoVendas } from '../componentes/GraficoVendas'
import { dia, hoje, moeda, numero } from '../formato'

const PERIODOS = [[7, '7 dias'], [30, '30 dias'], [90, '90 dias']] as const

/** CSV com ponto e vírgula, vírgula decimal e BOM: abre certo no Excel em português. */
function baixarCsv(r: Relatorio) {
  const texto = (s: string) => `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`
  const decimal = (n: number) => n.toFixed(2).replace('.', ',')
  const linhas = [
    'Posição;Código;Produto;Categoria;Quantidade;Receita (R$);Lucro bruto (R$);Participação (%)',
    ...r.produtos.map((p) => [p.posicao, texto(p.sku), texto(p.nome), texto(p.categoria), p.quantidade, decimal(p.receita), decimal(p.lucro),
      String(p.participacao).replace('.', ',')].join(';')),
  ]
  const url = URL.createObjectURL(new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `mais-vendidos-${r.de}-a-${r.ate}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Relatorios() {
  const [de, setDe] = useState(hoje(29))
  const [ate, setAte] = useState(hoje())
  const { data: r, error } = useQuery({
    queryKey: ['relatorio', de, ate],
    queryFn: () => api.get<Relatorio>('/relatorios/vendas', { de, ate }),
    placeholderData: keepPreviousData,
    enabled: de !== '' && ate !== '',
  })
  const maior = r ? Math.max(...r.produtos.map((p) => p.participacao), 1) : 1

  return (
    <>
      <Cabecalho titulo="Relatórios">
        {/* a demonstração roda em páginas que bloqueiam downloads */}
        {!DEMO && <button className="secundario" disabled={!r?.produtos.length || error !== null} onClick={() => baixarCsv(r!)}>Baixar CSV</button>}
      </Cabecalho>
      <div className="filtros">
        <div className="opcoes" role="group" aria-label="Período">
          {PERIODOS.map(([n, nome]) => (
            <button key={n} type="button" aria-pressed={ate === hoje() && de === hoje(n - 1)} onClick={() => { setDe(hoje(n - 1)); setAte(hoje()) }}>{nome}</button>
          ))}
        </div>
        <label>De <input type="date" value={de} max={ate} onChange={(e) => setDe(e.target.value)} /></label>
        <label>até <input type="date" value={ate} min={de} onChange={(e) => setAte(e.target.value)} /></label>
      </div>
      <Erro erro={error} />
      {r && !error && (
        <>
          <section>
            <h2>Vendas de {dia(r.de)} a {dia(r.ate)}</h2>
            <dl className="numeros">
              <div className="principal"><dt>Faturamento</dt><dd>{moeda(r.resumo.faturamento)}</dd></div>
              <div><dt>Lucro bruto</dt><dd>{moeda(r.resumo.lucro)}</dd></div>
              <div><dt>Vendas</dt><dd>{numero(r.resumo.vendas)}</dd></div>
              <div><dt>Ticket médio</dt><dd>{moeda(r.resumo.ticketMedio)}</dd></div>
            </dl>
            <GraficoVendas dias={r.vendasPorDia} />
          </section>
          <section className="ranking">
            <h2>Produtos mais vendidos</h2>
            {r.produtos.length === 0 ? <p className="vazio">Nenhuma venda no período.</p> : (
              <div className="rolagem">
                <table>
                  <thead><tr><th className="num">Posição</th><th>Produto</th><th className="num">Quantidade</th><th className="num">Receita</th><th className="num">Lucro bruto</th><th>Parte da receita</th></tr></thead>
                  <tbody>
                    {r.produtos.map((p) => (
                      <tr key={p.produtoId}>
                        <td className="num">{p.posicao}º</td>
                        <td><strong>{p.nome}</strong><small>{p.categoria}</small></td>
                        <td className="num">{numero(p.quantidade)}</td>
                        <td className="num">{moeda(p.receita)}</td>
                        <td className="num">{moeda(p.lucro)}</td>
                        <td><div className="parte"><span><i style={{ width: `${(100 * p.participacao) / maior}%` }} /></span>{p.participacao.toLocaleString('pt-BR')}%</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
