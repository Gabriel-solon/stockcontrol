package br.com.stockcontrol.estoque;

import br.com.stockcontrol.produto.Produto;
import br.com.stockcontrol.seguranca.Usuario;
import br.com.stockcontrol.venda.Venda;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/** Registro imutável: um erro de lançamento se corrige com outra movimentação. */
@Entity
@Table(name = "movimentacao_estoque")
public class Movimentacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "produto_id")
    private Produto produto;
    @Enumerated(EnumType.STRING)
    private TipoMovimentacao tipo;
    @Enumerated(EnumType.STRING)
    private MotivoMovimentacao motivo;
    private int quantidade;
    private int saldoApos;
    private BigDecimal custoUnitario;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "venda_id")
    private Venda venda;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    private String observacao;
    private Instant criadaEm = Instant.now();

    protected Movimentacao() {
    }

    Movimentacao(Produto produto, TipoMovimentacao tipo, MotivoMovimentacao motivo, int quantidade,
                 BigDecimal custoUnitario, Venda venda, Usuario usuario, String observacao) {
        this.produto = produto;
        this.tipo = tipo;
        this.motivo = motivo;
        this.quantidade = quantidade;
        this.saldoApos = produto.getEstoqueAtual();
        this.custoUnitario = custoUnitario;
        this.venda = venda;
        this.usuario = usuario;
        this.observacao = observacao;
    }

    public Long getId() {
        return id;
    }

    public Produto getProduto() {
        return produto;
    }

    public TipoMovimentacao getTipo() {
        return tipo;
    }

    public MotivoMovimentacao getMotivo() {
        return motivo;
    }

    public int getQuantidade() {
        return quantidade;
    }

    public int getSaldoApos() {
        return saldoApos;
    }

    public BigDecimal getCustoUnitario() {
        return custoUnitario;
    }

    public Venda getVenda() {
        return venda;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public String getObservacao() {
        return observacao;
    }

    public Instant getCriadaEm() {
        return criadaEm;
    }
}
