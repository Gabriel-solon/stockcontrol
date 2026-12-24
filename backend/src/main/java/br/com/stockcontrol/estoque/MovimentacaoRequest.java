package br.com.stockcontrol.estoque;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record MovimentacaoRequest(
        @NotNull(message = "Escolha o produto.") Long produtoId,
        @NotNull(message = "Escolha entrada ou saída.") TipoMovimentacao tipo,
        @NotNull(message = "Escolha o motivo.") MotivoMovimentacao motivo,
        @Min(value = 1, message = "A quantidade precisa ser maior que zero.")
        @Max(value = 1_000_000, message = "O limite é 1.000.000.") int quantidade,
        @DecimalMin(value = "0", message = "O custo não pode ser negativo.")
        @Digits(integer = 10, fraction = 4, message = "Use até 4 casas decimais.") BigDecimal custoUnitario,
        @Size(max = 300) String observacao) {
}
