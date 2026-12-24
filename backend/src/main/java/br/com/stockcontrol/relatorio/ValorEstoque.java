package br.com.stockcontrol.relatorio;

import java.math.BigDecimal;

public record ValorEstoque(long produtos, long unidades, BigDecimal valorCusto) {
}
