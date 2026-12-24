import { useEffect, useRef, useState } from 'react'
import type { VendasDia } from '../api/tipos'
import { dia, diaCurto, moeda, moedaInteira, plural } from '../formato'

type Barra = { rotulo: string; eixo: string; vendas: number; total: number }

/** Junta os dias em semanas ou meses quando o período é longo demais para uma barra por dia. */
function agrupar(dias: VendasDia[]): { barras: Barra[]; unidade: string } {
  if (dias.length <= 62) {
    return { unidade: 'dia', barras: dias.map((d) => ({ rotulo: dia(d.dia), eixo: diaCurto(d.dia), vendas: d.vendas, total: d.total })) }
  }
  const porMes = dias.length > 370
  const grupos = new Map<string, VendasDia[]>()
  dias.forEach((d, i) => {
    const chave = porMes ? d.dia.slice(0, 7) : String(Math.floor(i / 7))
    grupos.set(chave, [...(grupos.get(chave) ?? []), d])
  })
  return {
    unidade: porMes ? 'mês' : 'semana',
    barras: [...grupos.values()].map((g) => ({
      rotulo: `${dia(g[0].dia)} a ${dia(g[g.length - 1].dia)}`,
      eixo: porMes ? dia(g[0].dia).slice(3) : diaCurto(g[0].dia),
      vendas: g.reduce((t, d) => t + d.vendas, 0),
      total: g.reduce((t, d) => t + d.total, 0),
    })),
  }
}

function tetoRedondo(maximo: number) {
  if (maximo <= 0) return 100
  const base = 10 ** Math.floor(Math.log10(maximo))
  return [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * base).find((v) => v >= maximo)!
}

const ALTURA = 220
const M = { topo: 10, direita: 4, base: 24, esquerda: 66 }

export function GraficoVendas({ dias }: { dias: VendasDia[] }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(700)
  const [ativa, setAtiva] = useState<number | null>(null)

  useEffect(() => {
    const observador = new ResizeObserver(([e]) => setLargura(e.contentRect.width))
    observador.observe(caixa.current!)
    return () => observador.disconnect()
  }, [])

  const { barras, unidade } = agrupar(dias)
  const teto = tetoRedondo(Math.max(...barras.map((b) => b.total)))
  const util = Math.max(largura - M.esquerda - M.direita, 50)
  const passo = util / barras.length
  const w = Math.min(24, Math.max(2, passo - 2))
  const alturaUtil = ALTURA - M.topo - M.base
  const y = (v: number) => M.topo + alturaUtil * (1 - v / teto)
  const cadaRotulo = Math.ceil(52 / passo)
  const x = (i: number) => M.esquerda + passo * i + (passo - w) / 2
  const mostrada = ativa === null ? null : barras[ativa]

  return (
    <figure className="grafico" ref={caixa}>
      <svg
        width={largura} height={ALTURA} role="img" tabIndex={0}
        aria-label={`Faturamento por ${unidade}. Use as setas para percorrer as barras.`}
        onPointerMove={(e) => {
          const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - M.esquerda) / passo)
          setAtiva(i >= 0 && i < barras.length ? i : null)
        }}
        onPointerLeave={() => setAtiva(null)}
        onBlur={() => setAtiva(null)}
        onKeyDown={(e) => {
          const lado = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
          if (!lado) return
          e.preventDefault()
          setAtiva((i) => (i === null ? barras.length - 1 : Math.min(barras.length - 1, Math.max(0, i + lado))))
        }}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={M.esquerda} x2={largura - M.direita} y1={y(teto * f)} y2={y(teto * f)} className={f === 0 ? 'eixo' : 'grade'} />
            <text x={M.esquerda - 10} y={y(teto * f)} dy="0.35em" textAnchor="end">{moedaInteira(teto * f)}</text>
          </g>
        ))}
        {barras.map((b, i) => {
          const h = y(0) - y(b.total)
          const r = Math.min(4, w / 2, h)
          return (
            <g key={b.rotulo}>
              {h > 0 && (
                <path
                  className="barra" data-ativa={ativa === i} data-apagada={ativa !== null && ativa !== i}
                  d={`M${x(i)},${y(0)}v${-(h - r)}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${h - r}z`}
                />
              )}
              {i % cadaRotulo === 0 && passo * (barras.length - i) > 34 && (
                <text x={x(i) + w / 2} y={ALTURA - 6} textAnchor={i === 0 ? 'start' : 'middle'} dx={i === 0 ? -w / 2 : 0}>{b.eixo}</text>
              )}
            </g>
          )
        })}
      </svg>
      {mostrada && (
        <div className="dica" style={{ left: Math.min(Math.max(x(ativa!) + w / 2, 90), largura - 90) }}>
          <strong>{moeda(mostrada.total)}</strong>
          <span>{plural(mostrada.vendas, 'venda', 'vendas')}</span>
          <span>{mostrada.rotulo}</span>
        </div>
      )}
      <details>
        <summary>Ver em tabela</summary>
        <div className="rolagem">
          <table>
            <thead><tr><th>Período</th><th className="num">Vendas</th><th className="num">Faturamento</th></tr></thead>
            <tbody>
              {barras.map((b) => (
                <tr key={b.rotulo}><td>{b.rotulo}</td><td className="num">{b.vendas}</td><td className="num">{moeda(b.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
