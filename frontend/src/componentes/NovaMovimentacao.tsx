import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { api } from '../api/cliente'
import { type Motivo, MOTIVOS, MOTIVOS_MANUAIS, type Produto, type Tipo } from '../api/tipos'
import { numero, plural } from '../formato'
import { useAviso } from './Aviso'
import { Campo, Erro } from './Basicos'
import { EscolherProduto } from './EscolherProduto'
import { Janela } from './Janela'

export function NovaMovimentacao({ produtoInicial, aoFechar }: { produtoInicial?: Produto; aoFechar: () => void }) {
  const [produto, setProduto] = useState(produtoInicial)
  const [tipo, setTipo] = useState<Tipo>('ENTRADA')
  const [motivo, setMotivo] = useState<Motivo>('COMPRA')
  const [quantidade, setQuantidade] = useState('')
  const [falta, setFalta] = useState('')
  const consultas = useQueryClient()
  const avisar = useAviso()

  const salvar = useMutation({
    mutationFn: (corpo: object) => api.post('/movimentacoes', corpo),
    onSuccess: () => {
      consultas.invalidateQueries()
      avisar(tipo === 'ENTRADA' ? 'Entrada registrada.' : 'Saída registrada.')
      aoFechar()
    },
  })

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!produto) return setFalta('Escolha um produto.')
    const f = new FormData(e.currentTarget)
    salvar.mutate({
      produtoId: produto.id, tipo, motivo, quantidade: Number(quantidade),
      custoUnitario: f.get('custoUnitario') ? Number(f.get('custoUnitario')) : null,
      observacao: f.get('observacao'),
    })
  }

  const saldo = produto && quantidade ? produto.estoqueAtual + (tipo === 'ENTRADA' ? 1 : -1) * Number(quantidade) : null

  return (
    <Janela titulo="Registrar movimentação" aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        <div className="opcoes" role="radiogroup" aria-label="Tipo">
          {(['ENTRADA', 'SAIDA'] as const).map((t) => (
            <label key={t}>
              <input type="radio" name="tipo" checked={tipo === t} onChange={() => { setTipo(t); setMotivo(MOTIVOS_MANUAIS[t][0]) }} />
              {t === 'ENTRADA' ? 'Entrada' : 'Saída'}
            </label>
          ))}
        </div>
        {produto ? (
          <div className="escolhido">
            <span><strong>{produto.nome}</strong><small>{produto.sku}, {plural(produto.estoqueAtual, 'unidade', 'unidades')} em estoque</small></span>
            <button type="button" className="link" onClick={() => setProduto(undefined)}>Trocar</button>
          </div>
        ) : (
          <EscolherProduto rotulo="Buscar produto por nome ou código" aoEscolher={(p) => { setProduto(p); setFalta('') }} />
        )}
        {falta && <p className="erro" role="alert">{falta}</p>}
        <div className="colunas">
          <Campo rotulo="Motivo" nome="motivo" erro={salvar.error}>
            <select value={motivo} onChange={(e) => setMotivo(e.target.value as Motivo)}>
              {MOTIVOS_MANUAIS[tipo].map((m) => <option key={m} value={m}>{MOTIVOS[m]}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Quantidade" nome="quantidade" erro={salvar.error}
            ajuda={saldo === null ? undefined : saldo < 0 ? `Só há ${numero(produto!.estoqueAtual)} em estoque.` : `O estoque vai para ${numero(saldo)}.`}>
            <input type="number" min={1} max={1000000} step={1} required value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
          </Campo>
        </div>
        {motivo === 'COMPRA' && (
          <Campo rotulo="Custo unitário (R$)" nome="custoUnitario" erro={salvar.error} ajuda="Atualiza o custo médio do produto.">
            <input name="custoUnitario" type="number" min={0} step="0.0001" required />
          </Campo>
        )}
        <Campo rotulo="Observação (opcional)" nome="observacao" erro={salvar.error}>
          <input name="observacao" maxLength={300} placeholder="Ex.: nota fiscal 1234" />
        </Campo>
        <Erro erro={salvar.error} />
        <footer>
          <button disabled={salvar.isPending}>{tipo === 'ENTRADA' ? 'Registrar entrada' : 'Registrar saída'}</button>
        </footer>
      </form>
    </Janela>
  )
}
