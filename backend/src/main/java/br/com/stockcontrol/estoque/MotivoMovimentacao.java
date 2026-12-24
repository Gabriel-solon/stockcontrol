package br.com.stockcontrol.estoque;

/** Os motivos "manuais" podem ser lançados pela tela; os outros são gerados pelo sistema. */
public enum MotivoMovimentacao {
    ESTOQUE_INICIAL(false, TipoMovimentacao.ENTRADA),
    COMPRA(true, TipoMovimentacao.ENTRADA),
    DEVOLUCAO(true, TipoMovimentacao.ENTRADA),
    CANCELAMENTO_VENDA(false, TipoMovimentacao.ENTRADA),
    VENDA(false, TipoMovimentacao.SAIDA),
    PERDA(true, TipoMovimentacao.SAIDA),
    USO_INTERNO(true, TipoMovimentacao.SAIDA),
    AJUSTE(true, null);

    private final boolean manual;
    private final TipoMovimentacao tipo;

    MotivoMovimentacao(boolean manual, TipoMovimentacao tipo) {
        this.manual = manual;
        this.tipo = tipo;
    }

    boolean aceitaLancamentoManual(TipoMovimentacao pedido) {
        return manual && (tipo == null || tipo == pedido);
    }
}
