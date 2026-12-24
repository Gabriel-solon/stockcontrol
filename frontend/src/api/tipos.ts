export type Pagina<T> = { itens: T[]; pagina: number; tamanho: number; totalItens: number; totalPaginas: number }

export type Situacao = 'NORMAL' | 'BAIXO' | 'ZERADO'
export type Produto = {
  id: number
  sku: string
  nome: string
  categoria: string
  precoCusto: number
  precoVenda: number
  estoqueAtual: number
  estoqueMinimo: number
  situacao: Situacao
  fornecedorId: number | null
  fornecedorNome: string | null
}

export type Fornecedor = { id: number; nome: string; cnpj: string | null; email: string | null; telefone: string | null }

export type Tipo = 'ENTRADA' | 'SAIDA'
export const MOTIVOS = {
  ESTOQUE_INICIAL: 'Estoque inicial',
  COMPRA: 'Compra',
  DEVOLUCAO: 'Devolução',
  CANCELAMENTO_VENDA: 'Venda cancelada',
  VENDA: 'Venda',
  PERDA: 'Perda ou avaria',
  USO_INTERNO: 'Uso interno',
  AJUSTE: 'Ajuste de contagem',
} as const
export type Motivo = keyof typeof MOTIVOS
export const MOTIVOS_MANUAIS: Record<Tipo, Motivo[]> = {
  ENTRADA: ['COMPRA', 'DEVOLUCAO', 'AJUSTE'],
  SAIDA: ['PERDA', 'USO_INTERNO', 'AJUSTE'],
}
export type Movimentacao = {
  id: number
  produtoId: number
  produtoSku: string
  produtoNome: string
  tipo: Tipo
  motivo: Motivo
  quantidade: number
  saldoApos: number
  custoUnitario: number | null
  vendaId: number | null
  usuarioNome: string
  observacao: string | null
  criadaEm: string
}

export const PAGAMENTOS = {
  PIX: 'Pix',
  DINHEIRO: 'Dinheiro',
  DEBITO: 'Cartão de débito',
  CREDITO: 'Cartão de crédito',
  BOLETO: 'Boleto',
} as const
export type Pagamento = keyof typeof PAGAMENTOS
export type StatusVenda = 'CONCLUIDA' | 'CANCELADA'
export type VendaResumo = {
  id: number
  clienteNome: string | null
  formaPagamento: Pagamento
  status: StatusVenda
  total: number
  usuarioNome: string
  criadaEm: string
}
export type ItemVenda = { produtoId: number; sku: string; nome: string; quantidade: number; precoUnitario: number; subtotal: number }
export type Venda = VendaResumo & { subtotal: number; desconto: number; canceladaEm: string | null; itens: ItemVenda[] }

export type Resumo = { vendas: number; faturamento: number; lucro: number; ticketMedio: number }
export type VendasDia = { dia: string; vendas: number; total: number }
export type ProdutoVendido = {
  posicao: number
  produtoId: number
  sku: string
  nome: string
  categoria: string
  quantidade: number
  receita: number
  lucro: number
  participacao: number
}
export type Dashboard = {
  atual: Resumo
  anterior: Resumo
  estoque: { produtos: number; unidades: number; valorCusto: number }
  vendasPorDia: VendasDia[]
  maisVendidos: ProdutoVendido[]
  estoqueBaixo: Produto[]
}
export type Relatorio = { de: string; ate: string; resumo: Resumo; vendasPorDia: VendasDia[]; produtos: ProdutoVendido[] }
