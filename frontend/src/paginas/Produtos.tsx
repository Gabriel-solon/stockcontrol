import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/cliente'
import type { Fornecedor, Pagina, Produto } from '../api/tipos'
import { useAviso } from '../componentes/Aviso'
import { Cabecalho, Campo, Erro, Nivel, Paginacao } from '../componentes/Basicos'
import { Confirmar } from '../componentes/Confirmar'
import { useAtraso } from '../componentes/EscolherProduto'
import { Janela } from '../componentes/Janela'
import { moeda } from '../formato'

export function Produtos() {
  const [url] = useSearchParams()
  const [baixo, setBaixo] = useState(url.get('baixo') === '1')
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState('')
  const [pagina, setPagina] = useState(0)
  const [editando, setEditando] = useState<Produto | 'novo'>()
  const [excluindo, setExcluindo] = useState<Produto>()
  const busca = useAtraso(texto)

  const { data, error } = useQuery({
    queryKey: ['produtos', busca, categoria, baixo, pagina],
    queryFn: () => api.get<Pagina<Produto>>('/produtos', { busca, categoria, estoqueBaixo: baixo, pagina }),
    placeholderData: keepPreviousData,
  })
  const { data: categorias = [] } = useQuery({ queryKey: ['categorias'], queryFn: () => api.get<string[]>('/produtos/categorias') })
  const filtrando = busca !== '' || categoria !== '' || baixo

  return (
    <>
      <Cabecalho titulo="Produtos"><button onClick={() => setEditando('novo')}>Cadastrar produto</button></Cabecalho>
      <div className="filtros">
        <input type="search" aria-label="Buscar por nome ou código" placeholder="Buscar por nome ou código" value={texto}
          onChange={(e) => { setTexto(e.target.value); setPagina(0) }} />
        <select aria-label="Categoria" value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(0) }}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="marcar">
          <input type="checkbox" checked={baixo} onChange={(e) => { setBaixo(e.target.checked); setPagina(0) }} />
          Só estoque baixo
        </label>
      </div>
      <Erro erro={error} />
      {data && data.itens.length === 0 && (
        <p className="vazio">{filtrando ? 'Nenhum produto com esses filtros.' : 'Nenhum produto ainda. Cadastre o primeiro para começar a controlar o estoque.'}</p>
      )}
      {data && data.itens.length > 0 && (
        <div className="rolagem">
          <table>
            <thead><tr><th>Produto</th><th>Categoria</th><th>Estoque</th><th className="num">Custo médio</th><th className="num">Preço</th><th><span className="oculto">Ações</span></th></tr></thead>
            <tbody>
              {data.itens.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.nome}</strong><small>{p.sku}{p.fornecedorNome && `, ${p.fornecedorNome}`}</small></td>
                  <td>{p.categoria}</td>
                  <td><Nivel produto={p} /></td>
                  <td className="num">{moeda(p.precoCusto)}</td>
                  <td className="num">{moeda(p.precoVenda)}</td>
                  <td className="botoes">
                    <button className="link" onClick={() => setEditando(p)} aria-label={`Editar ${p.nome}`}>Editar</button>
                    <button className="link" onClick={() => setExcluindo(p)} aria-label={`Excluir ${p.nome}`}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Paginacao pagina={pagina} totalPaginas={data.totalPaginas} aoMudar={setPagina} />}
      {editando && <FormProduto produto={editando === 'novo' ? undefined : editando} categorias={categorias} aoFechar={() => setEditando(undefined)} />}
      {excluindo && (
        <Confirmar titulo="Excluir produto" acao="Excluir produto" aviso="Produto excluído." aoFechar={() => setExcluindo(undefined)}
          executar={() => api.excluir(`/produtos/${excluindo.id}`)}>
          {excluindo.nome} sai da lista, mas continua no histórico e nos relatórios.
        </Confirmar>
      )}
    </>
  )
}

function FormProduto({ produto, categorias, aoFechar }: { produto?: Produto; categorias: string[]; aoFechar: () => void }) {
  const consultas = useQueryClient()
  const avisar = useAviso()
  const { data: fornecedores } = useQuery({ queryKey: ['fornecedores'], queryFn: () => api.get<Fornecedor[]>('/fornecedores') })
  const salvar = useMutation({
    mutationFn: (corpo: object) => (produto ? api.put(`/produtos/${produto.id}`, corpo) : api.post('/produtos', corpo)),
    onSuccess: () => {
      consultas.invalidateQueries()
      avisar(produto ? 'Alterações salvas.' : 'Produto cadastrado.')
      aoFechar()
    },
  })

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const n = (nome: string) => Number(f.get(nome) || 0)
    salvar.mutate({
      sku: f.get('sku'), nome: f.get('nome'), categoria: f.get('categoria'), precoVenda: n('precoVenda'), precoCusto: n('precoCusto'),
      estoqueInicial: n('estoqueInicial'), estoqueMinimo: n('estoqueMinimo'), fornecedorId: n('fornecedorId') || null,
    })
  }

  const semVinculo = produto?.fornecedorId && fornecedores && !fornecedores.some((f) => f.id === produto.fornecedorId)
  return (
    <Janela titulo={produto ? 'Editar produto' : 'Cadastrar produto'} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        <Campo rotulo="Nome" nome="nome" erro={salvar.error}><input name="nome" required maxLength={160} defaultValue={produto?.nome} autoFocus /></Campo>
        <div className="colunas">
          <Campo rotulo="Código (SKU)" nome="sku" erro={salvar.error}><input name="sku" required maxLength={40} defaultValue={produto?.sku} /></Campo>
          <Campo rotulo="Categoria" nome="categoria" erro={salvar.error}>
            <input name="categoria" required maxLength={80} list="categorias" defaultValue={produto?.categoria} />
            <datalist id="categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
          </Campo>
          <Campo rotulo="Preço de venda (R$)" nome="precoVenda" erro={salvar.error}>
            <input name="precoVenda" type="number" min="0.01" step="0.01" required defaultValue={produto?.precoVenda} />
          </Campo>
          <Campo rotulo="Estoque mínimo" nome="estoqueMinimo" erro={salvar.error} ajuda="O alerta aparece quando chegar aqui.">
            <input name="estoqueMinimo" type="number" min={0} max={1000000} step={1} required defaultValue={produto?.estoqueMinimo ?? 0} />
          </Campo>
          {!produto && (
            <>
              <Campo rotulo="Custo unitário (R$)" nome="precoCusto" erro={salvar.error}><input name="precoCusto" type="number" min={0} step="0.0001" required /></Campo>
              <Campo rotulo="Estoque inicial" nome="estoqueInicial" erro={salvar.error}><input name="estoqueInicial" type="number" min={0} max={1000000} step={1} required defaultValue={0} /></Campo>
            </>
          )}
        </div>
        {fornecedores && (
          <Campo rotulo="Fornecedor" nome="fornecedorId" erro={salvar.error}>
            <select name="fornecedorId" defaultValue={produto?.fornecedorId ?? ''}>
              <option value="">Sem fornecedor</option>
              {semVinculo && <option value={produto.fornecedorId!}>{produto.fornecedorNome} (excluído)</option>}
              {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </Campo>
        )}
        {produto && <p className="nota">Para mudar o estoque ou o custo, registre uma movimentação.</p>}
        <Erro erro={salvar.error} />
        <footer><button disabled={salvar.isPending || !fornecedores}>{produto ? 'Salvar alterações' : 'Cadastrar produto'}</button></footer>
      </form>
    </Janela>
  )
}
