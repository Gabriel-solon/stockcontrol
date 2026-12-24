package br.com.stockcontrol.venda;

import jakarta.persistence.LockModeType;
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

public interface VendaRepository extends JpaRepository<Venda, Long>, JpaSpecificationExecutor<Venda> {

    @Override
    @EntityGraph(attributePaths = "usuario")
    Page<Venda> findAll(Specification<Venda> filtro, Pageable pagina);

    @Query("""
            select v from Venda v
            join fetch v.usuario
            join fetch v.itens i
            join fetch i.produto
            where v.id = :id
            """)
    Optional<Venda> buscarCompleta(@Param("id") Long id);

    /** Impede que dois cancelamentos simultâneos devolvam o estoque duas vezes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Venda v where v.id = :id")
    Optional<Venda> buscarComBloqueio(@Param("id") Long id);

    @Query("select i.produto.id from ItemVenda i where i.venda.id = :id")
    List<Long> produtosDaVenda(@Param("id") Long id);
}
