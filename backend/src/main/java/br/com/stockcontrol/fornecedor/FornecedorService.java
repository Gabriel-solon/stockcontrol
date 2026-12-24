package br.com.stockcontrol.fornecedor;

import br.com.stockcontrol.comum.NaoEncontradoException;
import br.com.stockcontrol.comum.RegraNegocioException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class FornecedorService {

    private final FornecedorRepository fornecedores;

    public FornecedorService(FornecedorRepository fornecedores) {
        this.fornecedores = fornecedores;
    }

    @Transactional(readOnly = true)
    public List<FornecedorResponse> listar() {
        return fornecedores.findByAtivoTrueOrderByNome().stream().map(FornecedorResponse::de).toList();
    }

    public FornecedorResponse criar(FornecedorRequest dados) {
        return salvar(new Fornecedor(), dados);
    }

    public FornecedorResponse atualizar(Long id, FornecedorRequest dados) {
        return salvar(buscar(id), dados);
    }

    /** Exclusão lógica: os produtos e o histórico continuam apontando para o fornecedor. */
    public void inativar(Long id) {
        buscar(id).inativar();
    }

    @Transactional(readOnly = true)
    public Fornecedor buscar(Long id) {
        return fornecedores.findById(id)
                .filter(Fornecedor::isAtivo)
                .orElseThrow(() -> new NaoEncontradoException("Fornecedor não encontrado."));
    }

    private FornecedorResponse salvar(Fornecedor fornecedor, FornecedorRequest dados) {
        String cnpj = Cnpj.limpar(dados.cnpj());
        if (cnpj != null) {
            if (!Cnpj.valido(cnpj)) {
                throw new RegraNegocioException("CNPJ inválido. Confira os dígitos.");
            }
            fornecedores.findByCnpj(cnpj)
                    .filter(outro -> !outro.getId().equals(fornecedor.getId()))
                    .ifPresent(outro -> {
                        throw new RegraNegocioException("Este CNPJ já está cadastrado para " + outro.getNome() + ".");
                    });
        }
        fornecedor.atualizar(dados.nome().trim(), cnpj, vazioParaNull(dados.email()), vazioParaNull(dados.telefone()));
        return FornecedorResponse.de(fornecedores.save(fornecedor));
    }

    private static String vazioParaNull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
