package br.com.stockcontrol.estoque;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface MovimentacaoRepository extends JpaRepository<Movimentacao, Long>, JpaSpecificationExecutor<Movimentacao> {

    @Override
    @EntityGraph(attributePaths = {"produto", "usuario"})
    Page<Movimentacao> findAll(Specification<Movimentacao> filtro, Pageable pagina);
}
