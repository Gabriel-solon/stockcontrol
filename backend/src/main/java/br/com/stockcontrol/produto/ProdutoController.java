package br.com.stockcontrol.produto;

import br.com.stockcontrol.comum.Pagina;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/produtos")
public class ProdutoController {

    private final ProdutoService service;

    public ProdutoController(ProdutoService service) {
        this.service = service;
    }

    @GetMapping
    Pagina<ProdutoResponse> listar(@RequestParam(required = false) String busca,
                                   @RequestParam(required = false) String categoria,
                                   @RequestParam(defaultValue = "false") boolean estoqueBaixo,
                                   @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                   @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamanho) {
        return service.listar(busca, categoria, estoqueBaixo, pagina, tamanho);
    }

    @GetMapping("/estoque-baixo")
    List<ProdutoResponse> estoqueBaixo() {
        return service.comEstoqueBaixo();
    }

    @GetMapping("/categorias")
    List<String> categorias() {
        return service.categorias();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ProdutoResponse criar(@Valid @RequestBody ProdutoRequest dados) {
        return service.criar(dados);
    }

    @PutMapping("/{id}")
    ProdutoResponse atualizar(@PathVariable Long id, @Valid @RequestBody ProdutoRequest dados) {
        return service.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void inativar(@PathVariable Long id) {
        service.inativar(id);
    }
}
