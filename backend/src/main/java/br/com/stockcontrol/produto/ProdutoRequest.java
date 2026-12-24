package br.com.stockcontrol.produto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** estoqueInicial e precoCusto só valem no cadastro; depois, os dois mudam pelas movimentações. */
public record ProdutoRequest(
        @NotBlank(message = "Informe o código.") @Size(max = 40) String sku,
        @NotBlank(message = "Informe o nome.") @Size(max = 160) String nome,
        @NotBlank(message = "Informe a categoria.") @Size(max = 80) String categoria,
        @NotNull(message = "Informe o preço de venda.")
        @DecimalMin(value = "0.01", message = "O preço precisa ser maior que zero.")
        @Digits(integer = 10, fraction = 2, message = "Use até 2 casas decimais.") BigDecimal precoVenda,
        @DecimalMin(value = "0", message = "O custo não pode ser negativo.")
        @Digits(integer = 10, fraction = 4, message = "Use até 4 casas decimais.") BigDecimal precoCusto,
        @Min(value = 0, message = "Não pode ser negativo.")
        @Max(value = 1_000_000, message = "O limite é 1.000.000.") int estoqueInicial,
        @Min(value = 0, message = "Não pode ser negativo.")
        @Max(value = 1_000_000, message = "O limite é 1.000.000.") int estoqueMinimo,
        Long fornecedorId) {
}
