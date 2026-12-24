package br.com.stockcontrol.relatorio;

import br.com.stockcontrol.comum.Periodo;
import br.com.stockcontrol.produto.ProdutoResponse;
import br.com.stockcontrol.produto.ProdutoService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
public class RelatorioController {

    public record Dashboard(ResumoVendas atual, ResumoVendas anterior, ValorEstoque estoque,
                            List<VendasDia> vendasPorDia, List<ProdutoVendido> maisVendidos,
                            List<ProdutoResponse> estoqueBaixo) {
    }

    public record Relatorio(LocalDate de, LocalDate ate, ResumoVendas resumo, List<VendasDia> vendasPorDia,
                            List<ProdutoVendido> produtos) {
    }

    private final RelatorioRepository relatorios;
    private final ProdutoService produtos;
    private final Clock relogio;

    public RelatorioController(RelatorioRepository relatorios, ProdutoService produtos, Clock relogio) {
        this.relatorios = relatorios;
        this.produtos = produtos;
        this.relogio = relogio;
    }

    /** Últimos 30 dias, comparados com os 30 anteriores. */
    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        Periodo periodo = Periodo.ouUltimos30Dias(null, null, LocalDate.now(relogio));
        return new Dashboard(relatorios.resumo(periodo), relatorios.resumo(periodo.anterior()),
                relatorios.valorEstoque(), relatorios.vendasPorDia(periodo), relatorios.maisVendidos(periodo, 5),
                produtos.comEstoqueBaixo());
    }

    @GetMapping("/relatorios/vendas")
    public Relatorio vendas(@RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate de,
                            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate ate,
                            @RequestParam(defaultValue = "50") @Min(1) @Max(500) int limite) {
        Periodo periodo = Periodo.ouUltimos30Dias(de, ate, LocalDate.now(relogio));
        return new Relatorio(periodo.de(), periodo.ate(), relatorios.resumo(periodo),
                relatorios.vendasPorDia(periodo), relatorios.maisVendidos(periodo, limite));
    }
}
