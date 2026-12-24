import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/cliente'
import { type Pagamento, PAGAMENTOS, type Produto, type Venda } from '../api/tipos'
import { useAviso } from '../componentes/Aviso'
import { Cabecalho, Campo, Erro } from '../componentes/Basicos'
import { EscolherProduto } from '../componentes/EscolherProduto'
import { moeda, numero } from '../formato'

type Item = { produto: Produto; quantidade: number }

export function NovaVenda() {
  const [itens, setItens] = useState<Item[]>([])
  const [cliente, setCliente] = useState('')
  const [pagamento, setPagamento] = useState<Pagamento>('PIX')
  const [desconto, setDesconto] = useState('')
  const ir = useNavigate()
  const consultas = useQueryClient()
  const avisar = useAviso()

  const concluir = useMutation({
    mutationFn: () => api.post<Venda>('/vendas', {
      clienteNome: cliente, formaPagamento: pagamento, desconto: Number(desconto || 0),
      itens: itens.map((i) => ({ produtoId: i.produto.id, quantidade: i.quantidade })),
    }),
    onSuccess: (v) => {
      consultas.invalidateQueries()
      avisar(`Venda nº ${v.id} registrada.`)
      ir('/vendas')
    },
  })

  function adicionar(p: Produto) {
    concluir.reset()
    setItens((lista) => lista.some((i) => i.produto.id === p.id)
      ? lista.map((i) => (i.produto.id === p.id ? { produto: p, quantidade: i.quantidade + 1 } : i))
      : [...lista, { produto: p, quantidade: 1 }])
  }
  const mudar = (id: number, quantidade: number) => setItens(itens.map((i) => (i.produto.id === id ? { ...i, quantidade } : i)))

  // conta em centavos para não somar erros de ponto flutuante
  const subtotal = itens.reduce((t, i) => t + Math.round(i.produto.precoVenda * 100) * i.quantidade, 0) / 100
  const total = Math.round((subtotal - Number(desconto || 0)) * 100) / 100
  const semEstoque = itens.some((i) => i.quantidade > i.produto.estoqueAtual)
  const invalido = itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade < 1)

  return (
    <>
      <Cabecalho titulo="Nova venda" />
      <form className="caixa" onSubmit={(e) => { e.preventDefault(); concluir.mutate() }}>
        <section>
          <EscolherProduto rotulo="Buscar produto por nome ou código" aoEscolher={adicionar} autoFocus />
          {itens.length === 0 ? <p className="vazio">Busque um produto para começar a venda.</p> : (
            <ul className="itens">
              {itens.map(({ produto: p, quantidade }) => (
                <li key={p.id}>
                  <div>
                    <strong>{p.nome}</strong>
                    {quantidade > p.estoqueAtual
                      ? <small className="erro-campo">{p.estoqueAtual === 0 ? 'Sem estoque' : `Só há ${numero(p.estoqueAtual)} em estoque`}</small>
                      : <small>{moeda(p.precoVenda)} cada, {numero(p.estoqueAtual)} em estoque</small>}
                  </div>
                  <input type="number" min={1} step={1} required aria-label={`Quantidade de ${p.nome}`} value={quantidade || ''}
                    onChange={(e) => mudar(p.id, Number(e.target.value))} />
                  <span className="num">{moeda((Math.round(p.precoVenda * 100) * quantidade) / 100)}</span>
                  <button type="button" className="link" aria-label={`Tirar ${p.nome}`} onClick={() => setItens(itens.filter((i) => i.produto.id !== p.id))}>Tirar</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="fechamento">
          <Campo rotulo="Cliente (opcional)" nome="clienteNome" erro={concluir.error}><input value={cliente} maxLength={160} onChange={(e) => setCliente(e.target.value)} /></Campo>
          <Campo rotulo="Pagamento" nome="formaPagamento" erro={concluir.error}>
            <select value={pagamento} onChange={(e) => setPagamento(e.target.value as Pagamento)}>
              {Object.entries(PAGAMENTOS).map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Desconto (R$)" nome="desconto" erro={concluir.error} ajuda={total < 0 ? 'O desconto passou do valor da venda.' : undefined}>
            <input type="number" min={0} step="0.01" value={desconto} onChange={(e) => setDesconto(e.target.value)} />
          </Campo>
          <dl className="conta">
            <div><dt>Subtotal</dt><dd>{moeda(subtotal)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{moeda(Math.max(total, 0))}</dd></div>
          </dl>
          <Erro erro={concluir.error} />
          <button disabled={itens.length === 0 || semEstoque || invalido || total < 0 || concluir.isPending}>Concluir venda</button>
        </section>
      </form>
    </>
  )
}
