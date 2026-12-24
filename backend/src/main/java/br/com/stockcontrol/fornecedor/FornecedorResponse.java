package br.com.stockcontrol.fornecedor;

public record FornecedorResponse(Long id, String nome, String cnpj, String email, String telefone) {

    static FornecedorResponse de(Fornecedor f) {
        return new FornecedorResponse(f.getId(), f.getNome(), f.getCnpj(), f.getEmail(), f.getTelefone());
    }
}
