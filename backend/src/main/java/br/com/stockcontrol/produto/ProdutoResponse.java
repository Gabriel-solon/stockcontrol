package br.com.stockcontrol.produto;

import br.com.stockcontrol.fornecedor.Fornecedor;
import java.math.BigDecimal;

public record ProdutoResponse(Long id, String sku, String nome, String categoria, BigDecimal precoCusto,
                              BigDecimal precoVenda, int estoqueAtual, int estoqueMinimo,
                              SituacaoEstoque situacao, Long fornecedorId, String fornecedorNome) {

    public static ProdutoResponse de(Produto p) {
        Fornecedor f = p.getFornecedor();
        return new ProdutoResponse(p.getId(), p.getSku(), p.getNome(), p.getCategoria(), p.getPrecoCusto(),
                p.getPrecoVenda(), p.getEstoqueAtual(), p.getEstoqueMinimo(), SituacaoEstoque.de(p),
                f == null ? null : f.getId(), f == null ? null : f.getNome());
    }
}
