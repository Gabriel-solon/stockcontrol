package br.com.stockcontrol.fornecedor;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FornecedorRequest(
        @NotBlank(message = "Informe o nome.") @Size(max = 160) String nome,
        @Size(max = 18) String cnpj,
        @Email(message = "E-mail inválido.") @Size(max = 160) String email,
        @Size(max = 30) String telefone) {
}
