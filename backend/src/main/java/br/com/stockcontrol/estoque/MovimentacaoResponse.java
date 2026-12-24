package br.com.stockcontrol.estoque;

import java.math.BigDecimal;
import java.time.Instant;

public record MovimentacaoResponse(Long id, Long produtoId, String produtoSku, String produtoNome,
                                   TipoMovimentacao tipo, MotivoMovimentacao motivo, int quantidade, int saldoApos,
                                   BigDecimal custoUnitario, Long vendaId, String usuarioNome, String observacao,
                                   Instant criadaEm) {

    static MovimentacaoResponse de(Movimentacao m) {
        return new MovimentacaoResponse(m.getId(), m.getProduto().getId(), m.getProduto().getSku(),
                m.getProduto().getNome(), m.getTipo(), m.getMotivo(), m.getQuantidade(), m.getSaldoApos(),
                m.getCustoUnitario(), m.getVenda() == null ? null : m.getVenda().getId(),
                m.getUsuario().getNome(), m.getObservacao(), m.getCriadaEm());
    }
}
