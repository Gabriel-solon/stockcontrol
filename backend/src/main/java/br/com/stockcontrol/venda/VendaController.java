package br.com.stockcontrol.venda;

import br.com.stockcontrol.comum.Pagina;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vendas")
public class VendaController {

    private final VendaService service;

    public VendaController(VendaService service) {
        this.service = service;
    }

    @GetMapping
    Pagina<VendaResumo> listar(@RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate de,
                               @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate ate,
                               @RequestParam(required = false) StatusVenda status,
                               @RequestParam(defaultValue = "0") @Min(0) int pagina,
                               @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamanho) {
        return service.listar(de, ate, status, pagina, tamanho);
    }

    @GetMapping("/{id}")
    VendaResponse detalhar(@PathVariable Long id) {
        return service.detalhar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    VendaResponse registrar(@Valid @RequestBody VendaRequest dados) {
        return service.registrar(dados);
    }

    @PostMapping("/{id}/cancelamento")
    VendaResponse cancelar(@PathVariable Long id) {
        return service.cancelar(id);
    }
}
