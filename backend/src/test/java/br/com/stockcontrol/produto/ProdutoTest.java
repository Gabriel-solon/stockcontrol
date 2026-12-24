package br.com.stockcontrol.produto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import br.com.stockcontrol.comum.RegraNegocioException;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class ProdutoTest {

    @Test
    void compraRecalculaOCustoMedioPonderado() {
        Produto p = produto(10, "20.00");
        p.entrar(30, new BigDecimal("24.00"));
        assertEquals(40, p.getEstoqueAtual());
        // (10 x 20 + 30 x 24) / 40
        assertEquals(new BigDecimal("23.0000"), p.getPrecoCusto());
    }

    @Test
    void entradaSemCustoMantemOCustoMedio() {
        Produto p = produto(10, "20.00");
        p.entrar(5, null);
        assertEquals(0, new BigDecimal("20").compareTo(p.getPrecoCusto()));
    }

    @Test
    void naoDeixaOEstoqueNegativo() {
        Produto p = produto(3, "20.00");
        assertThrows(RegraNegocioException.class, () -> p.sair(4));
        assertEquals(3, p.getEstoqueAtual());
    }

    @Test
    void naoExcluiProdutoComEstoque() {
        Produto p = produto(3, "20.00");
        assertThrows(RegraNegocioException.class, p::inativar);
        p.sair(3);
        p.inativar();
        assertEquals(false, p.isAtivo());
    }

    @Test
    void situacaoSegueOEstoqueMinimo() {
        Produto p = produto(6, "20.00");
        assertEquals(SituacaoEstoque.NORMAL, SituacaoEstoque.de(p));
        p.sair(1);
        assertEquals(SituacaoEstoque.BAIXO, SituacaoEstoque.de(p));
        p.sair(5);
        assertEquals(SituacaoEstoque.ZERADO, SituacaoEstoque.de(p));
    }

    private static Produto produto(int estoque, String custo) {
        Produto p = new Produto();
        p.atualizar("TST-1", "Produto de teste", "Testes", new BigDecimal("30.00"), 5, null);
        p.entrar(estoque, new BigDecimal(custo));
        return p;
    }
}
