package br.com.stockcontrol.produto;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProdutoRepository extends JpaRepository<Produto, Long>, JpaSpecificationExecutor<Produto> {

    /**
     * SELECT ... FOR UPDATE: duas vendas simultâneas do mesmo produto esperam uma pela outra.
     * A ordem fixa por id evita deadlock entre vendas com vários produtos em comum.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Produto p where p.id in :ids order by p.id")
    List<Produto> buscarComBloqueio(@Param("ids") Collection<Long> ids);

    /** Traz o fornecedor na mesma consulta e evita o problema N+1 na listagem. */
    @Override
    @EntityGraph(attributePaths = "fornecedor")
    Page<Produto> findAll(Specification<Produto> filtro, Pageable pagina);

    @EntityGraph(attributePaths = "fornecedor")
    @Query("""
            select p from Produto p
            where p.ativo = true and p.estoqueAtual <= p.estoqueMinimo
            order by p.estoqueAtual - p.estoqueMinimo, p.nome
            """)
    List<Produto> comEstoqueBaixo();

    @Query("select distinct p.categoria from Produto p where p.ativo = true order by p.categoria")
    List<String> categorias();

    Optional<Produto> findBySkuIgnoreCase(String sku);
}
