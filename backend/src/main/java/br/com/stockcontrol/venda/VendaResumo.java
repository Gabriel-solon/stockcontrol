package br.com.stockcontrol.venda;

import java.math.BigDecimal;
import java.time.Instant;

public record VendaResumo(Long id, String clienteNome, FormaPagamento formaPagamento, StatusVenda status,
                          BigDecimal total, String usuarioNome, Instant criadaEm) {

    static VendaResumo de(Venda v) {
        return new VendaResumo(v.getId(), v.getClienteNome(), v.getFormaPagamento(), v.getStatus(),
                v.getTotal(), v.getUsuario().getNome(), v.getCriadaEm());
    }
}
