package br.com.stockcontrol.estoque;

import br.com.stockcontrol.comum.NaoEncontradoException;
import br.com.stockcontrol.comum.Pagina;
import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.produto.Produto;
import br.com.stockcontrol.produto.ProdutoRepository;
import br.com.stockcontrol.seguranca.UsuarioLogado;
import br.com.stockcontrol.venda.Venda;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Único lugar que altera estoque. Toda alteração grava uma movimentação na mesma transação. */
@Service
@Transactional
public class EstoqueService {

    private final ProdutoRepository produtos;
    private final MovimentacaoRepository movimentacoes;
    private final UsuarioLogado usuarioLogado;
    private final Clock relogio;

    public EstoqueService(ProdutoRepository produtos, MovimentacaoRepository movimentacoes,
                          UsuarioLogado usuarioLogado, Clock relogio) {
        this.produtos = produtos;
        this.movimentacoes = movimentacoes;
        this.usuarioLogado = usuarioLogado;
        this.relogio = relogio;
    }

    /** Bloqueia os produtos até o fim da transação. Falha se algum não existir ou estiver excluído. */
    public Map<Long, Produto> bloquear(Collection<Long> ids) {
        Map<Long, Produto> encontrados = bloquearInclusiveInativos(ids);
        if (encontrados.size() != Set.copyOf(ids).size()
                || !encontrados.values().stream().allMatch(Produto::isAtivo)) {
            throw new NaoEncontradoException("Produto não encontrado.");
        }
        return encontrados;
    }

    public Produto bloquear(Long id) {
        return bloquear(List.of(id)).get(id);
    }

    /** Usado no cancelamento: a mercadoria volta mesmo que o produto tenha sido excluído depois da venda. */
    public Map<Long, Produto> bloquearInclusiveInativos(Collection<Long> ids) {
        return produtos.buscarComBloqueio(ids).stream().collect(Collectors.toMap(Produto::getId, Function.identity()));
    }

    /** Lançamento feito pela tela de movimentações. */
    public MovimentacaoResponse lancar(MovimentacaoRequest dados) {
        if (!dados.motivo().aceitaLancamentoManual(dados.tipo())) {
            throw new RegraNegocioException("Este motivo não vale para o tipo de movimentação escolhido.");
        }
        if (dados.motivo() == MotivoMovimentacao.COMPRA && dados.custoUnitario() == null) {
            throw new RegraNegocioException("Informe o custo unitário da compra.");
        }
        BigDecimal custoCompra = dados.motivo() == MotivoMovimentacao.COMPRA ? dados.custoUnitario() : null;
        Produto produto = bloquear(dados.produtoId());
        return MovimentacaoResponse.de(
                movimentar(produto, dados.tipo(), dados.motivo(), dados.quantidade(), custoCompra, null, dados.observacao()));
    }

    public void registrarEstoqueInicial(Produto produto, int quantidade, BigDecimal custo) {
        BigDecimal custoInicial = custo == null ? BigDecimal.ZERO : custo;
        if (quantidade > 0) {
            movimentar(produto, TipoMovimentacao.ENTRADA, MotivoMovimentacao.ESTOQUE_INICIAL, quantidade, custoInicial, null, null);
        } else {
            produto.definirCustoInicial(custoInicial);
        }
    }

    public void baixarVenda(Produto produto, int quantidade, Venda venda) {
        movimentar(produto, TipoMovimentacao.SAIDA, MotivoMovimentacao.VENDA, quantidade, null, venda, null);
    }

    public void devolverVenda(Produto produto, int quantidade, BigDecimal custoDaVenda, Venda venda) {
        movimentar(produto, TipoMovimentacao.ENTRADA, MotivoMovimentacao.CANCELAMENTO_VENDA, quantidade, custoDaVenda, venda, null);
    }

    /** O produto precisa estar bloqueado (ou ser novo). custoEntrada != null recalcula o custo médio. */
    private Movimentacao movimentar(Produto produto, TipoMovimentacao tipo, MotivoMovimentacao motivo, int quantidade,
                                    BigDecimal custoEntrada, Venda venda, String observacao) {
        if (tipo == TipoMovimentacao.ENTRADA) {
            produto.entrar(quantidade, custoEntrada);
        } else {
            produto.sair(quantidade);
        }
        BigDecimal custo = custoEntrada != null ? custoEntrada : produto.getPrecoCusto();
        String nota = observacao == null || observacao.isBlank() ? null : observacao.trim();
        return movimentacoes.save(new Movimentacao(
                produto, tipo, motivo, quantidade, custo, venda, usuarioLogado.referencia(), nota));
    }

    @Transactional(readOnly = true)
    public Pagina<MovimentacaoResponse> historico(Long produtoId, TipoMovimentacao tipo, LocalDate de, LocalDate ate,
                                                  int pagina, int tamanho) {
        var pedido = PageRequest.of(pagina, tamanho, Sort.by(Sort.Direction.DESC, "criadaEm", "id"));
        return Pagina.de(movimentacoes.findAll(filtro(produtoId, tipo, de, ate), pedido), MovimentacaoResponse::de);
    }

    private Specification<Movimentacao> filtro(Long produtoId, TipoMovimentacao tipo, LocalDate de, LocalDate ate) {
        return (raiz, consulta, cb) -> {
            List<Predicate> condicoes = new ArrayList<>();
            if (produtoId != null) {
                condicoes.add(cb.equal(raiz.get("produto").get("id"), produtoId));
            }
            if (tipo != null) {
                condicoes.add(cb.equal(raiz.get("tipo"), tipo));
            }
            if (de != null) {
                condicoes.add(cb.greaterThanOrEqualTo(raiz.<Instant>get("criadaEm"), inicioDoDia(de)));
            }
            if (ate != null) {
                condicoes.add(cb.lessThan(raiz.<Instant>get("criadaEm"), inicioDoDia(ate.plusDays(1))));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };
    }

    private Instant inicioDoDia(LocalDate dia) {
        return dia.atStartOfDay(relogio.getZone()).toInstant();
    }
}
