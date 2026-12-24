package br.com.stockcontrol.produto;

import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.fornecedor.Fornecedor;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/** O estoque não tem setter: só muda por {@link #entrar} e {@link #sair}, chamados pelo EstoqueService. */
@Entity
public class Produto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String sku;
    private String nome;
    private String categoria;
    private BigDecimal precoCusto = BigDecimal.ZERO;
    private BigDecimal precoVenda;
    private int estoqueAtual;
    private int estoqueMinimo;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fornecedor_id")
    private Fornecedor fornecedor;
    private boolean ativo = true;
    private Instant criadoEm = Instant.now();

    public void atualizar(String sku, String nome, String categoria, BigDecimal precoVenda,
                          int estoqueMinimo, Fornecedor fornecedor) {
        this.sku = sku;
        this.nome = nome;
        this.categoria = categoria;
        this.precoVenda = precoVenda;
        this.estoqueMinimo = estoqueMinimo;
        this.fornecedor = fornecedor;
    }

    /**
     * Soma ao estoque. Com custo informado, recalcula o custo médio ponderado:
     * (estoque x custo atual + entrada x custo novo) / estoque final.
     */
    public void entrar(int quantidade, BigDecimal custoUnitario) {
        int novoEstoque;
        try {
            novoEstoque = Math.addExact(estoqueAtual, quantidade);
        } catch (ArithmeticException e) {
            throw new RegraNegocioException("Quantidade acima do limite permitido.");
        }
        if (custoUnitario != null) {
            BigDecimal valorAtual = precoCusto.multiply(BigDecimal.valueOf(estoqueAtual));
            BigDecimal valorEntrada = custoUnitario.multiply(BigDecimal.valueOf(quantidade));
            precoCusto = valorAtual.add(valorEntrada)
                    .divide(BigDecimal.valueOf(novoEstoque), 4, RoundingMode.HALF_UP);
        }
        estoqueAtual = novoEstoque;
    }

    /** Para produto cadastrado sem estoque: guarda o custo sem gerar movimentação. */
    public void definirCustoInicial(BigDecimal custo) {
        precoCusto = custo;
    }

    public void sair(int quantidade) {
        if (quantidade > estoqueAtual) {
            throw new RegraNegocioException("Estoque insuficiente de %s: há %d, foram pedidos %d."
                    .formatted(nome, estoqueAtual, quantidade));
        }
        estoqueAtual -= quantidade;
    }

    public void inativar() {
        if (estoqueAtual > 0) {
            throw new RegraNegocioException(
                    "Ainda há %d em estoque. Registre a saída antes de excluir o produto.".formatted(estoqueAtual));
        }
        ativo = false;
    }

    public Long getId() {
        return id;
    }

    public String getSku() {
        return sku;
    }

    public String getNome() {
        return nome;
    }

    public String getCategoria() {
        return categoria;
    }

    public BigDecimal getPrecoCusto() {
        return precoCusto;
    }

    public BigDecimal getPrecoVenda() {
        return precoVenda;
    }

    public int getEstoqueAtual() {
        return estoqueAtual;
    }

    public int getEstoqueMinimo() {
        return estoqueMinimo;
    }

    public Fornecedor getFornecedor() {
        return fornecedor;
    }

    public boolean isAtivo() {
        return ativo;
    }
}
