package br.com.stockcontrol.venda;

import br.com.stockcontrol.comum.NaoEncontradoException;
import br.com.stockcontrol.comum.Pagina;
import br.com.stockcontrol.estoque.EstoqueService;
import br.com.stockcontrol.produto.Produto;
import br.com.stockcontrol.seguranca.UsuarioLogado;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class VendaService {

    private final VendaRepository vendas;
    private final EstoqueService estoque;
    private final UsuarioLogado usuarioLogado;
    private final Clock relogio;

    public VendaService(VendaRepository vendas, EstoqueService estoque, UsuarioLogado usuarioLogado, Clock relogio) {
        this.vendas = vendas;
        this.estoque = estoque;
        this.usuarioLogado = usuarioLogado;
        this.relogio = relogio;
    }

    /** Venda, itens, baixa de estoque e histórico: ou grava tudo, ou não grava nada. */
    public VendaResponse registrar(VendaRequest dados) {
        // o mesmo produto em duas linhas vira um item só
        Map<Long, Integer> quantidades = new TreeMap<>();
        dados.itens().forEach(item -> quantidades.merge(item.produtoId(), item.quantidade(), Integer::sum));

        Map<Long, Produto> produtos = estoque.bloquear(quantidades.keySet());
        String cliente = dados.clienteNome() == null || dados.clienteNome().isBlank() ? null : dados.clienteNome().trim();
        Venda venda = new Venda(cliente, dados.formaPagamento(), usuarioLogado.referencia());
        quantidades.forEach((id, quantidade) -> venda.adicionar(produtos.get(id), quantidade));
        venda.aplicarDesconto(dados.desconto() == null ? BigDecimal.ZERO : dados.desconto());
        vendas.save(venda);

        quantidades.forEach((id, quantidade) -> estoque.baixarVenda(produtos.get(id), quantidade, venda));
        return VendaResponse.de(venda);
    }

    /** Devolve a mercadoria ao estoque e tira a venda dos relatórios, sem apagar nada. */
    public VendaResponse cancelar(Long id) {
        Venda venda = vendas.buscarComBloqueio(id).orElseThrow(VendaService::naoEncontrada);
        venda.cancelar(relogio.instant());
        // bloqueia os produtos antes de carregar os itens, para ler o estoque já atualizado
        Map<Long, Produto> produtos = estoque.bloquearInclusiveInativos(vendas.produtosDaVenda(id));
        for (ItemVenda item : venda.getItens()) {
            estoque.devolverVenda(produtos.get(item.getProduto().getId()), item.getQuantidade(),
                    item.getCustoUnitario(), venda);
        }
        return VendaResponse.de(venda);
    }

    @Transactional(readOnly = true)
    public VendaResponse detalhar(Long id) {
        return vendas.buscarCompleta(id).map(VendaResponse::de).orElseThrow(VendaService::naoEncontrada);
    }

    @Transactional(readOnly = true)
    public Pagina<VendaResumo> listar(LocalDate de, LocalDate ate, StatusVenda status, int pagina, int tamanho) {
        var pedido = PageRequest.of(pagina, tamanho, Sort.by(Sort.Direction.DESC, "criadaEm", "id"));
        return Pagina.de(vendas.findAll(filtro(de, ate, status), pedido), VendaResumo::de);
    }

    private Specification<Venda> filtro(LocalDate de, LocalDate ate, StatusVenda status) {
        return (raiz, consulta, cb) -> {
            List<Predicate> condicoes = new ArrayList<>();
            if (status != null) {
                condicoes.add(cb.equal(raiz.get("status"), status));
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

    private static NaoEncontradoException naoEncontrada() {
        return new NaoEncontradoException("Venda não encontrada.");
    }
}
