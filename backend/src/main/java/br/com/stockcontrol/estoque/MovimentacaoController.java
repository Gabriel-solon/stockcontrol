package br.com.stockcontrol.estoque;

import br.com.stockcontrol.comum.Pagina;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/movimentacoes")
public class MovimentacaoController {

    private final EstoqueService service;

    public MovimentacaoController(EstoqueService service) {
        this.service = service;
    }

    @GetMapping
    Pagina<MovimentacaoResponse> historico(@RequestParam(required = false) Long produtoId,
                                           @RequestParam(required = false) TipoMovimentacao tipo,
                                           @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate de,
                                           @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate ate,
                                           @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                           @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamanho) {
        return service.historico(produtoId, tipo, de, ate, pagina, tamanho);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    MovimentacaoResponse lancar(@Valid @RequestBody MovimentacaoRequest dados) {
        return service.lancar(dados);
    }
}
