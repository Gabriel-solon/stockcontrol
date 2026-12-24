package br.com.stockcontrol.comum;

/** Pedido válido no formato, mas proibido por uma regra do negócio. Vira HTTP 422. */
public class RegraNegocioException extends RuntimeException {

    public RegraNegocioException(String mensagem) {
        super(mensagem);
    }
}
