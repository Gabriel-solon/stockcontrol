package br.com.stockcontrol.produto;

import br.com.stockcontrol.comum.Pagina;
import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.estoque.EstoqueService;
import br.com.stockcontrol.fornecedor.Fornecedor;
import br.com.stockcontrol.fornecedor.FornecedorService;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProdutoService {

    private final ProdutoRepository produtos;
    private final FornecedorService fornecedores;
    private final EstoqueService estoque;

    public ProdutoService(ProdutoRepository produtos, FornecedorService fornecedores, EstoqueService estoque) {
        this.produtos = produtos;
        this.fornecedores = fornecedores;
        this.estoque = estoque;
    }

    @Transactional(readOnly = true)
    public Pagina<ProdutoResponse> listar(String busca, String categoria, boolean estoqueBaixo, int pagina, int tamanho) {
        var pedido = PageRequest.of(pagina, tamanho, Sort.by("nome", "id"));
        return Pagina.de(produtos.findAll(filtro(busca, categoria, estoqueBaixo), pedido), ProdutoResponse::de);
    }

    @Transactional(readOnly = true)
    public List<ProdutoResponse> comEstoqueBaixo() {
        return produtos.comEstoqueBaixo().stream().map(ProdutoResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public List<String> categorias() {
        return produtos.categorias();
    }

    public ProdutoResponse criar(ProdutoRequest dados) {
        Produto produto = new Produto();
        preencher(produto, dados);
        produtos.save(produto);
        estoque.registrarEstoqueInicial(produto, dados.estoqueInicial(), dados.precoCusto());
        return ProdutoResponse.de(produto);
    }

    public ProdutoResponse atualizar(Long id, ProdutoRequest dados) {
        // bloqueia a linha para não sobrescrever o estoque de uma venda simultânea
        Produto produto = estoque.bloquear(id);
        preencher(produto, dados);
        return ProdutoResponse.de(produto);
    }

    public void inativar(Long id) {
        estoque.bloquear(id).inativar();
    }

    private void preencher(Produto produto, ProdutoRequest dados) {
        String sku = dados.sku().trim().toUpperCase(Locale.ROOT);
        produtos.findBySkuIgnoreCase(sku)
                .filter(outro -> !outro.getId().equals(produto.getId()))
                .ifPresent(outro -> {
                    throw new RegraNegocioException("O código " + sku + " já é usado por " + outro.getNome() + ".");
                });
        produto.atualizar(sku, dados.nome().trim(), dados.categoria().trim(), dados.precoVenda(),
                dados.estoqueMinimo(), fornecedor(produto, dados.fornecedorId()));
    }

    /** Mantém o vínculo com um fornecedor já excluído, mas não deixa criar um novo. */
    private Fornecedor fornecedor(Produto produto, Long fornecedorId) {
        if (fornecedorId == null) {
            return null;
        }
        Fornecedor atual = produto.getFornecedor();
        return atual != null && atual.getId().equals(fornecedorId) ? atual : fornecedores.buscar(fornecedorId);
    }

    /** Monta só as condições realmente informadas, em vez de "(:x is null or ...)". */
    private static Specification<Produto> filtro(String busca, String categoria, boolean estoqueBaixo) {
        return (raiz, consulta, cb) -> {
            List<Predicate> condicoes = new ArrayList<>();
            condicoes.add(cb.isTrue(raiz.<Boolean>get("ativo")));
            if (busca != null && !busca.isBlank()) {
                String termo = busca.trim().toLowerCase(Locale.ROOT);
                condicoes.add(cb.or(
                        cb.greaterThan(cb.locate(cb.lower(raiz.<String>get("nome")), termo), 0),
                        cb.greaterThan(cb.locate(cb.lower(raiz.<String>get("sku")), termo), 0)));
            }
            if (categoria != null && !categoria.isBlank()) {
                condicoes.add(cb.equal(raiz.get("categoria"), categoria));
            }
            if (estoqueBaixo) {
                condicoes.add(cb.lessThanOrEqualTo(
                        raiz.<Integer>get("estoqueAtual"), raiz.<Integer>get("estoqueMinimo")));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };
    }
}
