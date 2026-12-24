package br.com.stockcontrol.produto;

public enum SituacaoEstoque {
    NORMAL, BAIXO, ZERADO;

    static SituacaoEstoque de(Produto p) {
        if (p.getEstoqueAtual() == 0) {
            return ZERADO;
        }
        return p.getEstoqueAtual() <= p.getEstoqueMinimo() ? BAIXO : NORMAL;
    }
}
