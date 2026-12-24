package br.com.stockcontrol.relatorio;

import java.math.BigDecimal;

public record ResumoVendas(long vendas, BigDecimal faturamento, BigDecimal lucro, BigDecimal ticketMedio) {
}
