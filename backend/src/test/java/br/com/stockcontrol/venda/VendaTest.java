package br.com.stockcontrol.venda;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.produto.Produto;
import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class VendaTest {

    @Test
    void calculaTotalComDesconto() {
        Venda venda = venda();
        venda.aplicarDesconto(new BigDecimal("9.90"));
        assertEquals(new BigDecimal("89.80"), venda.subtotal());
        assertEquals(new BigDecimal("79.90"), venda.getTotal());
    }

    @Test
    void recusaDescontoMaiorQueAVenda() {
        assertThrows(RegraNegocioException.class, () -> venda().aplicarDesconto(new BigDecimal("89.81")));
    }

    @Test
    void reajusteDePrecoNaoMudaVendaAntiga() {
        Produto produto = produto("44.90");
        Venda venda = new Venda(null, FormaPagamento.PIX, null);
        venda.adicionar(produto, 1);
        produto.atualizar("TST-1", "Produto", "Testes", new BigDecimal("60.00"), 0, null);
        assertEquals(new BigDecimal("44.90"), venda.getTotal());
    }

    @Test
    void naoCancelaDuasVezes() {
        Venda venda = venda();
        venda.cancelar(Instant.now());
        assertThrows(RegraNegocioException.class, () -> venda.cancelar(Instant.now()));
    }

    private static Venda venda() {
        Venda venda = new Venda(null, FormaPagamento.PIX, null);
        venda.adicionar(produto("44.90"), 2);
        return venda;
    }

    private static Produto produto(String preco) {
        Produto p = new Produto();
        p.atualizar("TST-1", "Produto", "Testes", new BigDecimal(preco), 0, null);
        return p;
    }
}
