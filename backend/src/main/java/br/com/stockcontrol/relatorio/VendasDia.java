package br.com.stockcontrol.relatorio;

import java.math.BigDecimal;
import java.time.LocalDate;

public record VendasDia(LocalDate dia, long vendas, BigDecimal total) {
}
