package br.com.stockcontrol.venda;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record VendaResponse(Long id, String clienteNome, FormaPagamento formaPagamento, StatusVenda status,
                            BigDecimal subtotal, BigDecimal desconto, BigDecimal total, String usuarioNome,
                            Instant criadaEm, Instant canceladaEm, List<Item> itens) {

    public record Item(Long produtoId, String sku, String nome, int quantidade, BigDecimal precoUnitario,
                       BigDecimal subtotal) {
    }

    static VendaResponse de(Venda v) {
        List<Item> itens = v.getItens().stream()
                .map(i -> new Item(i.getProduto().getId(), i.getProduto().getSku(), i.getProduto().getNome(),
                        i.getQuantidade(), i.getPrecoUnitario(), i.subtotal()))
                .toList();
        return new VendaResponse(v.getId(), v.getClienteNome(), v.getFormaPagamento(), v.getStatus(), v.subtotal(),
                v.getDesconto(), v.getTotal(), v.getUsuario().getNome(), v.getCriadaEm(), v.getCanceladaEm(), itens);
    }
}
