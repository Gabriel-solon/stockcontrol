package br.com.stockcontrol.venda;

import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.produto.Produto;
import br.com.stockcontrol.seguranca.Usuario;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Venda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String clienteNome;
    @Enumerated(EnumType.STRING)
    private FormaPagamento formaPagamento;
    @Enumerated(EnumType.STRING)
    private StatusVenda status = StatusVenda.CONCLUIDA;
    private BigDecimal desconto = BigDecimal.ZERO;
    private BigDecimal total = BigDecimal.ZERO;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    private Instant criadaEm = Instant.now();
    private Instant canceladaEm;
    @OneToMany(mappedBy = "venda", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<ItemVenda> itens = new ArrayList<>();

    protected Venda() {
    }

    Venda(String clienteNome, FormaPagamento formaPagamento, Usuario usuario) {
        this.clienteNome = clienteNome;
        this.formaPagamento = formaPagamento;
        this.usuario = usuario;
    }

    /** Preço e custo são copiados do produto agora; reajustes futuros não mudam esta venda. */
    void adicionar(Produto produto, int quantidade) {
        itens.add(new ItemVenda(this, produto, quantidade));
        total = subtotal().subtract(desconto);
    }

    void aplicarDesconto(BigDecimal valor) {
        if (valor.compareTo(subtotal()) > 0) {
            throw new RegraNegocioException("O desconto não pode ser maior que o valor da venda.");
        }
        desconto = valor;
        total = subtotal().subtract(desconto);
    }

    void cancelar(Instant quando) {
        if (status == StatusVenda.CANCELADA) {
            throw new RegraNegocioException("Esta venda já foi cancelada.");
        }
        status = StatusVenda.CANCELADA;
        canceladaEm = quando;
    }

    public BigDecimal subtotal() {
        return itens.stream().map(ItemVenda::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public Long getId() {
        return id;
    }

    public String getClienteNome() {
        return clienteNome;
    }

    public FormaPagamento getFormaPagamento() {
        return formaPagamento;
    }

    public StatusVenda getStatus() {
        return status;
    }

    public BigDecimal getDesconto() {
        return desconto;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public Instant getCriadaEm() {
        return criadaEm;
    }

    public Instant getCanceladaEm() {
        return canceladaEm;
    }

    public List<ItemVenda> getItens() {
        return itens;
    }
}
