package br.com.stockcontrol.venda;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/** O preço não vem do navegador: quem define é o cadastro do produto. */
public record VendaRequest(
        @Size(max = 160) String clienteNome,
        @NotNull(message = "Escolha a forma de pagamento.") FormaPagamento formaPagamento,
        @DecimalMin(value = "0", message = "O desconto não pode ser negativo.")
        @Digits(integer = 10, fraction = 2, message = "Use até 2 casas decimais.") BigDecimal desconto,
        @NotEmpty(message = "Adicione pelo menos um produto.") @Size(max = 200) List<@Valid @NotNull Item> itens) {

    public record Item(
            @NotNull(message = "Escolha o produto.") Long produtoId,
            @Min(value = 1, message = "A quantidade precisa ser maior que zero.")
            @Max(value = 1_000_000, message = "O limite é 1.000.000.") int quantidade) {
    }
}
