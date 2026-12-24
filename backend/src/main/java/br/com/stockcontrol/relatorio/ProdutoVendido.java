package br.com.stockcontrol.relatorio;

import java.math.BigDecimal;

public record ProdutoVendido(long posicao, long produtoId, String sku, String nome, String categoria,
                             long quantidade, BigDecimal receita, BigDecimal lucro, BigDecimal participacao) {
}
