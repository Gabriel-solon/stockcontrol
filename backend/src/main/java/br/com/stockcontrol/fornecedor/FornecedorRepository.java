package br.com.stockcontrol.fornecedor;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FornecedorRepository extends JpaRepository<Fornecedor, Long> {

    List<Fornecedor> findByAtivoTrueOrderByNome();

    Optional<Fornecedor> findByCnpj(String cnpj);
}
