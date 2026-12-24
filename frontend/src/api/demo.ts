/**
 * API de mentira para a demonstração: repete em memória as regras do backend, com os mesmos dados do
 * perfil "demo". Recarregar a página volta tudo ao início. Não entra na versão de produção.
 */
import { ErroApi, type Params } from './cliente'
import dados from './demo-dados.json'
import type {
  Dashboard, Fornecedor, Motivo, Movimentacao, Pagamento, Pagina, Produto, ProdutoVendido, Relatorio, Resumo, StatusVenda,
  Tipo, Venda, VendaResumo, VendasDia,
} from './tipos'

const DIA = 86_400_000
const USUARIO = 'Marina (demo)'
const hoje0 = new Date().setHours(0, 0, 0, 0)
const desloca = hoje0 - dados.base

type ProdutoDb = Omit<Produto, 'situacao' | 'fornecedorNome'> & { ativo: boolean }
type ItemDb = { produtoId: number; quantidade: number; preco: number; custo: number }
type VendaDb = {
  id: number; clienteNome: string | null; formaPagamento: Pagamento; status: StatusVenda; desconto: number; total: number
  criadaEm: number; canceladaEm: number | null; usuarioNome: string; itens: ItemDb[]
}
type MovDb = {
  id: number; produtoId: number; tipo: Tipo; motivo: Motivo; quantidade: number; saldoApos: number
  custoUnitario: number | null; vendaId: number | null; criadaEm: number; observacao: string | null; usuarioNome: string
}
type Linha = (string | number | null)[]

const fornecedores = (dados.fornecedores as Linha[]).map(
  ([id, nome, cnpj, email, telefone]) => ({ id, nome, cnpj, email, telefone, ativo: true }) as Fornecedor & { ativo: boolean },
)
const produtos = (dados.produtos as Linha[]).map(
  ([id, sku, nome, categoria, precoCusto, precoVenda, estoqueAtual, estoqueMinimo, fornecedorId]) =>
    ({ id, sku, nome, categoria, precoCusto, precoVenda, estoqueAtual, estoqueMinimo, fornecedorId, ativo: true }) as ProdutoDb,
)
const vendas = (dados.vendas as Linha[]).map(
  ([id, clienteNome, formaPagamento, status, desconto, total, criada, cancelada]) =>
    ({
      id, clienteNome, formaPagamento, status, desconto, total, usuarioNome: USUARIO, itens: [],
      criadaEm: Number(criada) + desloca, canceladaEm: cancelada === null ? null : Number(cancelada) + desloca,
    }) as unknown as VendaDb,
)
const vendaPorId = new Map(vendas.map((v) => [v.id, v]))
for (const [vendaId, produtoId, quantidade, preco, custo] of dados.itens as number[][]) {
  vendaPorId.get(vendaId)!.itens.push({ produtoId, quantidade, preco, custo })
}
const movs = (dados.movs as Linha[]).map(
  ([id, produtoId, tipo, motivo, quantidade, saldoApos, custoUnitario, vendaId, criada]) =>
    ({
      id, produtoId, tipo, motivo, quantidade, saldoApos, custoUnitario, vendaId,
      criadaEm: Number(criada) + desloca, observacao: null, usuarioNome: USUARIO,
    }) as MovDb,
)

const centavos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const proximoId = (lista: { id: number }[]) => Math.max(0, ...lista.map((x) => x.id)) + 1
const soma = <T,>(lista: T[], f: (x: T) => number) => lista.reduce((t, x) => t + f(x), 0)
const regra = (mensagem: string) => new ErroApi(422, mensagem)
const isoDia = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const inicio = (dia: string) => new Date(`${dia}T00:00:00`).getTime()
const maisDias = (dia: string, n: number) => isoDia(inicio(dia) + n * DIA + DIA / 2)

const verProduto = ({ ativo: _, ...p }: ProdutoDb): Produto => ({
  ...p,
  situacao: p.estoqueAtual === 0 ? 'ZERADO' : p.estoqueAtual <= p.estoqueMinimo ? 'BAIXO' : 'NORMAL',
  fornecedorNome: fornecedores.find((f) => f.id === p.fornecedorId)?.nome ?? null,
})
const verVenda = (v: VendaDb): Venda => ({
  ...v,
  criadaEm: new Date(v.criadaEm).toISOString(),
  canceladaEm: v.canceladaEm ? new Date(v.canceladaEm).toISOString() : null,
  subtotal: centavos(soma(v.itens, (i) => i.quantidade * i.preco)),
  itens: v.itens.map((i) => {
    const p = produtos.find((x) => x.id === i.produtoId)!
    return { produtoId: p.id, sku: p.sku, nome: p.nome, quantidade: i.quantidade, precoUnitario: i.preco, subtotal: centavos(i.quantidade * i.preco) }
  }),
})

function paginar<T, R>(lista: T[], params: Params, ver: (x: T) => R): Pagina<R> {
  const pagina = Number(params.pagina ?? 0)
  const tamanho = Number(params.tamanho ?? 20)
  return {
    itens: lista.slice(pagina * tamanho, (pagina + 1) * tamanho).map(ver),
    pagina, tamanho, totalItens: lista.length, totalPaginas: Math.ceil(lista.length / tamanho),
  }
}

const noPeriodo = (ms: number, de?: unknown, ate?: unknown) =>
  (!de || ms >= inicio(String(de))) && (!ate || ms < inicio(maisDias(String(ate), 1)))

function acharProduto(id: number) {
  const p = produtos.find((x) => x.id === id && x.ativo)
  if (!p) throw new ErroApi(404, 'Produto não encontrado.')
  return p
}

function movimentar(p: ProdutoDb, tipo: Tipo, motivo: Motivo, quantidade: number, custo: number | null, vendaId: number | null, observacao: string | null) {
  if (tipo === 'ENTRADA') {
    if (custo !== null) p.precoCusto = Math.round(((p.estoqueAtual * p.precoCusto + quantidade * custo) / (p.estoqueAtual + quantidade)) * 1e4) / 1e4
    p.estoqueAtual += quantidade
  } else {
    if (quantidade > p.estoqueAtual) throw regra(`Estoque insuficiente de ${p.nome}: há ${p.estoqueAtual}, foram pedidos ${quantidade}.`)
    p.estoqueAtual -= quantidade
  }
  movs.push({
    id: proximoId(movs), produtoId: p.id, tipo, motivo, quantidade, saldoApos: p.estoqueAtual,
    custoUnitario: custo ?? p.precoCusto, vendaId, criadaEm: Date.now(), observacao: observacao || null, usuarioNome: 'Visitante',
  })
}

function resumo(de: string, ate: string): Resumo {
  const lista = vendas.filter((v) => v.status === 'CONCLUIDA' && noPeriodo(v.criadaEm, de, ate))
  const faturamento = centavos(soma(lista, (v) => v.total))
  return {
    vendas: lista.length, faturamento, ticketMedio: lista.length ? centavos(faturamento / lista.length) : 0,
    lucro: centavos(faturamento - soma(lista, (v) => soma(v.itens, (i) => i.quantidade * i.custo))),
  }
}

function porDia(de: string, ate: string): VendasDia[] {
  const dias: VendasDia[] = []
  for (let dia = de; dia <= ate; dia = maisDias(dia, 1)) dias.push({ dia, ...(({ vendas, faturamento }) => ({ vendas, total: faturamento }))(resumo(dia, dia)) })
  return dias
}

function maisVendidos(de: string, ate: string, limite: number): ProdutoVendido[] {
  const mapa = new Map<number, { quantidade: number; receita: number; custo: number }>()
  for (const v of vendas) {
    if (v.status !== 'CONCLUIDA' || !noPeriodo(v.criadaEm, de, ate)) continue
    const rateio = v.total + v.desconto ? v.total / (v.total + v.desconto) : 0
    for (const i of v.itens) {
      const x = mapa.get(i.produtoId) ?? { quantidade: 0, receita: 0, custo: 0 }
      x.quantidade += i.quantidade
      x.receita += i.quantidade * i.preco * rateio
      x.custo += i.quantidade * i.custo
      mapa.set(i.produtoId, x)
    }
  }
  const linhas = [...mapa].sort(([, a], [, b]) => b.quantidade - a.quantidade || b.receita - a.receita)
  const total = soma(linhas, ([, x]) => x.receita)
  return linhas.slice(0, limite).map(([id, x]) => {
    const p = produtos.find((y) => y.id === id)!
    return {
      posicao: linhas.filter(([, y]) => y.quantidade > x.quantidade).length + 1,
      produtoId: id, sku: p.sku, nome: p.nome, categoria: p.categoria, quantidade: x.quantidade,
      receita: centavos(x.receita), lucro: centavos(x.receita - x.custo), participacao: total ? Math.round((1000 * x.receita) / total) / 10 : 0,
    }
  })
}

const baixos = () =>
  produtos.filter((p) => p.ativo && p.estoqueAtual <= p.estoqueMinimo)
    .sort((a, b) => a.estoqueAtual - a.estoqueMinimo - (b.estoqueAtual - b.estoqueMinimo)).map(verProduto)

function salvarProduto(corpo: any, id?: number): Produto {
  const sku = corpo.sku.trim().toUpperCase()
  const outro = produtos.find((p) => p.sku === sku && p.id !== id)
  if (outro) throw regra(`O código ${sku} já é usado por ${outro.nome}.`)
  const campos = {
    sku, nome: corpo.nome.trim(), categoria: corpo.categoria.trim(), precoVenda: corpo.precoVenda,
    estoqueMinimo: corpo.estoqueMinimo, fornecedorId: corpo.fornecedorId,
  }
  if (id) return verProduto(Object.assign(acharProduto(id), campos))
  const novo: ProdutoDb = { ...campos, id: proximoId(produtos), precoCusto: corpo.precoCusto ?? 0, estoqueAtual: 0, ativo: true }
  produtos.push(novo)
  if (corpo.estoqueInicial > 0) movimentar(novo, 'ENTRADA', 'ESTOQUE_INICIAL', corpo.estoqueInicial, corpo.precoCusto ?? 0, null, null)
  return verProduto(novo)
}

function salvarFornecedor(corpo: any, id?: number): Fornecedor {
  const cnpj = corpo.cnpj?.replace(/[.\-/\s]/g, '').toUpperCase() || null
  if (cnpj && !cnpjValido(cnpj)) throw regra('CNPJ inválido. Confira os dígitos.')
  const outro = cnpj && fornecedores.find((f) => f.cnpj === cnpj && f.id !== id)
  if (outro) throw regra(`Este CNPJ já está cadastrado para ${outro.nome}.`)
  const campos = { nome: corpo.nome.trim(), cnpj, email: corpo.email || null, telefone: corpo.telefone || null }
  if (id) return Object.assign(fornecedores.find((f) => f.id === id)!, campos)
  const novo = { ...campos, id: proximoId(fornecedores), ativo: true }
  fornecedores.push(novo)
  return novo
}

function cnpjValido(cnpj: string) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || new Set(cnpj).size === 1) return false
  const digito = (n: number) => {
    let total = 0
    for (let i = n - 1, peso = 2; i >= 0; i--, peso = peso === 9 ? 2 : peso + 1) total += (cnpj.charCodeAt(i) - 48) * peso
    return total % 11 < 2 ? 0 : 11 - (total % 11)
  }
  return digito(12) === Number(cnpj[12]) && digito(13) === Number(cnpj[13])
}

function registrarVenda(corpo: any): Venda {
  const quantidades = new Map<number, number>()
  for (const i of corpo.itens) quantidades.set(i.produtoId, (quantidades.get(i.produtoId) ?? 0) + i.quantidade)
  const itens = [...quantidades].map(([id, quantidade]) => {
    const p = acharProduto(id)
    if (quantidade > p.estoqueAtual) throw regra(`Estoque insuficiente de ${p.nome}: há ${p.estoqueAtual}, foram pedidos ${quantidade}.`)
    return { produtoId: id, quantidade, preco: p.precoVenda, custo: p.precoCusto }
  })
  const subtotal = centavos(soma(itens, (i) => i.quantidade * i.preco))
  const desconto = corpo.desconto ?? 0
  if (desconto > subtotal) throw regra('O desconto não pode ser maior que o valor da venda.')
  const venda: VendaDb = {
    id: proximoId(vendas), clienteNome: corpo.clienteNome?.trim() || null, formaPagamento: corpo.formaPagamento, status: 'CONCLUIDA',
    desconto, total: centavos(subtotal - desconto), criadaEm: Date.now(), canceladaEm: null, usuarioNome: 'Visitante', itens,
  }
  vendas.push(venda)
  for (const i of itens) movimentar(acharProduto(i.produtoId), 'SAIDA', 'VENDA', i.quantidade, null, venda.id, null)
  return verVenda(venda)
}

function cancelarVenda(id: number): Venda {
  const v = vendas.find((x) => x.id === id)!
  if (v.status === 'CANCELADA') throw regra('Esta venda já foi cancelada.')
  v.status = 'CANCELADA'
  v.canceladaEm = Date.now()
  for (const i of v.itens) movimentar(produtos.find((p) => p.id === i.produtoId)!, 'ENTRADA', 'CANCELAMENTO_VENDA', i.quantidade, i.custo, v.id, null)
  return verVenda(v)
}

export function responder(metodo: string, caminho: string, params: Params, corpo?: any): unknown {
  const [, recurso, parte, acao] = caminho.split('/')
  const id = Number(parte)
  const hoje = isoDia(Date.now())
  switch (`${metodo} ${recurso}`) {
    case 'GET produtos': {
      if (parte === 'categorias') return [...new Set(produtos.filter((p) => p.ativo).map((p) => p.categoria))].sort((a, b) => a.localeCompare(b))
      const termo = String(params.busca ?? '').trim().toLowerCase()
      const lista = produtos
        .filter((p) => p.ativo && (!termo || p.nome.toLowerCase().includes(termo) || p.sku.toLowerCase().includes(termo)))
        .filter((p) => (!params.categoria || p.categoria === params.categoria) && (!params.estoqueBaixo || p.estoqueAtual <= p.estoqueMinimo))
        .sort((a, b) => a.nome.localeCompare(b.nome))
      return paginar(lista, params, verProduto)
    }
    case 'POST produtos': return salvarProduto(corpo)
    case 'PUT produtos': return salvarProduto(corpo, id)
    case 'DELETE produtos': {
      const p = acharProduto(id)
      if (p.estoqueAtual > 0) throw regra(`Ainda há ${p.estoqueAtual} em estoque. Registre a saída antes de excluir o produto.`)
      p.ativo = false
      return
    }
    case 'GET fornecedores': return fornecedores.filter((f) => f.ativo).map((f) => ({ ...f })).sort((a, b) => a.nome.localeCompare(b.nome))
    case 'POST fornecedores': return salvarFornecedor(corpo)
    case 'PUT fornecedores': return salvarFornecedor(corpo, id)
    case 'DELETE fornecedores': fornecedores.find((f) => f.id === id)!.ativo = false; return
    case 'GET movimentacoes': {
      const lista = movs
        .filter((m) => (!params.produtoId || m.produtoId === Number(params.produtoId)) && (!params.tipo || m.tipo === params.tipo))
        .filter((m) => noPeriodo(m.criadaEm, params.de, params.ate))
        .sort((a, b) => b.criadaEm - a.criadaEm || b.id - a.id)
      return paginar(lista, params, (m): Movimentacao => {
        const p = produtos.find((x) => x.id === m.produtoId)!
        return { ...m, criadaEm: new Date(m.criadaEm).toISOString(), produtoSku: p.sku, produtoNome: p.nome }
      })
    }
    case 'POST movimentacoes': {
      if (corpo.motivo === 'COMPRA' && corpo.custoUnitario == null) throw regra('Informe o custo unitário da compra.')
      return movimentar(acharProduto(corpo.produtoId), corpo.tipo, corpo.motivo, corpo.quantidade, corpo.motivo === 'COMPRA' ? corpo.custoUnitario : null, null, corpo.observacao)
    }
    case 'GET vendas': {
      if (parte) return verVenda(vendas.find((v) => v.id === id)!)
      const lista = vendas.filter((v) => (!params.status || v.status === params.status) && noPeriodo(v.criadaEm, params.de, params.ate))
        .sort((a, b) => b.criadaEm - a.criadaEm || b.id - a.id)
      return paginar(lista, params, (v): VendaResumo => verVenda(v))
    }
    case 'POST vendas': return acao === 'cancelamento' ? cancelarVenda(id) : registrarVenda(corpo)
    case 'GET dashboard': {
      const de = maisDias(hoje, -29)
      const ativos = produtos.filter((p) => p.ativo)
      return {
        atual: resumo(de, hoje), anterior: resumo(maisDias(de, -30), maisDias(de, -1)),
        estoque: { produtos: ativos.length, unidades: soma(ativos, (p) => p.estoqueAtual), valorCusto: centavos(soma(ativos, (p) => p.estoqueAtual * p.precoCusto)) },
        vendasPorDia: porDia(de, hoje), maisVendidos: maisVendidos(de, hoje, 5), estoqueBaixo: baixos(),
      } satisfies Dashboard
    }
    case 'GET relatorios': {
      const ate = String(params.ate || hoje)
      const de = String(params.de || maisDias(ate, -29))
      if (de > ate) throw regra('A data inicial não pode ser depois da data final.')
      if (inicio(ate) - inicio(de) > 731 * DIA) throw regra('Escolha um período de até 2 anos.')
      return { de, ate, resumo: resumo(de, ate), vendasPorDia: porDia(de, ate), produtos: maisVendidos(de, ate, 50) } satisfies Relatorio
    }
  }
  throw new ErroApi(404, 'Recurso não encontrado.')
}
