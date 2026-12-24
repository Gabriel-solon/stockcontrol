package br.com.stockcontrol;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import br.com.stockcontrol.comum.Periodo;
import br.com.stockcontrol.comum.RegraNegocioException;
import br.com.stockcontrol.estoque.EstoqueService;
import br.com.stockcontrol.estoque.MotivoMovimentacao;
import br.com.stockcontrol.estoque.MovimentacaoRequest;
import br.com.stockcontrol.estoque.TipoMovimentacao;
import br.com.stockcontrol.produto.ProdutoRepository;
import br.com.stockcontrol.produto.ProdutoRequest;
import br.com.stockcontrol.produto.ProdutoResponse;
import br.com.stockcontrol.produto.ProdutoService;
import br.com.stockcontrol.relatorio.ProdutoVendido;
import br.com.stockcontrol.relatorio.RelatorioRepository;
import br.com.stockcontrol.seguranca.Usuario;
import br.com.stockcontrol.seguranca.UsuarioLogado;
import br.com.stockcontrol.seguranca.UsuarioRepository;
import br.com.stockcontrol.venda.FormaPagamento;
import br.com.stockcontrol.venda.StatusVenda;
import br.com.stockcontrol.venda.VendaRequest;
import br.com.stockcontrol.venda.VendaResponse;
import br.com.stockcontrol.venda.VendaService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** Sobe a API inteira contra um PostgreSQL real em contêiner. Precisa do Docker ligado. */
@Testcontainers
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT,
        properties = {"app.admin.email=teste@stockcontrol.example", "app.admin.senha=senha-de-teste"})
class StockControlIntegracaoTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> BANCO = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired
    ProdutoService produtos;
    @Autowired
    ProdutoRepository produtoRepository;
    @Autowired
    EstoqueService estoque;
    @Autowired
    VendaService vendas;
    @Autowired
    RelatorioRepository relatorios;
    @Autowired
    UsuarioRepository usuarios;
    @Autowired
    TestRestTemplate http;
    @Autowired
    Clock relogio;
    @MockitoBean
    UsuarioLogado usuarioLogado;

    @BeforeEach
    void entrar() {
        Usuario usuario = usuarios.findByEmailIgnoreCase("teste@stockcontrol.example").orElseThrow();
        when(usuarioLogado.referencia()).thenReturn(usuario);
    }

    @Test
    void vendaBaixaEstoqueEGravaHistorico() {
        ProdutoResponse p = novoProduto(10);
        VendaResponse venda = vender(p, 3);

        assertEquals(7, estoqueDe(p));
        assertEquals(0, new BigDecimal("30.00").compareTo(venda.total()));
        var historico = estoque.historico(p.id(), null, null, null, 0, 10).itens();
        assertEquals(2, historico.size());
        assertEquals(MotivoMovimentacao.VENDA, historico.getFirst().motivo());
        assertEquals(7, historico.getFirst().saldoApos());
    }

    @Test
    void vendaSemEstoqueNaoGravaNada() {
        ProdutoResponse comEstoque = novoProduto(10);
        ProdutoResponse quaseSem = novoProduto(1);
        VendaRequest pedido = new VendaRequest(null, FormaPagamento.PIX, null, List.of(
                new VendaRequest.Item(comEstoque.id(), 2), new VendaRequest.Item(quaseSem.id(), 2)));

        assertThrows(RegraNegocioException.class, () -> vendas.registrar(pedido));
        assertEquals(10, estoqueDe(comEstoque));
        assertEquals(1, estoqueDe(quaseSem));
    }

    @Test
    void cancelamentoDevolveOEstoqueUmaVezSo() {
        ProdutoResponse p = novoProduto(10);
        Long id = vender(p, 4).id();

        assertEquals(StatusVenda.CANCELADA, vendas.cancelar(id).status());
        assertEquals(10, estoqueDe(p));
        assertThrows(RegraNegocioException.class, () -> vendas.cancelar(id));
        assertEquals(10, estoqueDe(p));
    }

    @Test
    void vendasSimultaneasNaoVendemAMesmaUnidade() throws Exception {
        ProdutoResponse p = novoProduto(5);
        List<Callable<Boolean>> tentativas = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            tentativas.add(() -> {
                try {
                    vender(p, 1);
                    return true;
                } catch (RegraNegocioException semEstoque) {
                    return false;
                }
            });
        }
        int concluidas = 0;
        try (ExecutorService executor = Executors.newFixedThreadPool(6)) {
            for (Future<Boolean> resultado : executor.invokeAll(tentativas)) {
                concluidas += resultado.get() ? 1 : 0;
            }
        }
        assertEquals(5, concluidas);
        assertEquals(0, estoqueDe(p));
    }

    @Test
    void compraAtualizaCustoMedio() {
        ProdutoResponse p = novoProduto(10);
        estoque.lancar(new MovimentacaoRequest(p.id(), TipoMovimentacao.ENTRADA, MotivoMovimentacao.COMPRA, 10,
                new BigDecimal("8.00"), null));
        BigDecimal custo = produtoRepository.findById(p.id()).orElseThrow().getPrecoCusto();
        assertEquals(0, new BigDecimal("6.00").compareTo(custo));
    }

    @Test
    void relatorioIgnoraVendasCanceladas() {
        ProdutoResponse p = novoProduto(10);
        vender(p, 2);
        vendas.cancelar(vender(p, 5).id());

        LocalDate hoje = LocalDate.now(relogio);
        ProdutoVendido linha = relatorios.maisVendidos(new Periodo(hoje, hoje), 500).stream()
                .filter(v -> v.produtoId() == p.id()).findFirst().orElseThrow();
        assertEquals(2, linha.quantidade());
        assertEquals(0, new BigDecimal("20.00").compareTo(linha.receita()));
        assertEquals(0, new BigDecimal("12.00").compareTo(linha.lucro()));
    }

    @Test
    void apiExigeLogin() {
        assertEquals(HttpStatus.UNAUTHORIZED, http.getForEntity("/api/dashboard", String.class).getStatusCode());

        Map<?, ?> login = http.postForObject("/api/auth/login",
                Map.of("email", "teste@stockcontrol.example", "senha", "senha-de-teste"), Map.class);
        HttpHeaders cabecalhos = new HttpHeaders();
        cabecalhos.setBearerAuth((String) login.get("token"));
        assertEquals(HttpStatus.OK, http.exchange("/api/dashboard", HttpMethod.GET,
                new HttpEntity<>(cabecalhos), String.class).getStatusCode());
    }

    private ProdutoResponse novoProduto(int estoqueInicial) {
        return produtos.criar(new ProdutoRequest("T-" + UUID.randomUUID(), "Produto de teste", "Testes",
                new BigDecimal("10.00"), new BigDecimal("4.00"), estoqueInicial, 2, null));
    }

    private VendaResponse vender(ProdutoResponse p, int quantidade) {
        return vendas.registrar(new VendaRequest(null, FormaPagamento.PIX, null,
                List.of(new VendaRequest.Item(p.id(), quantidade))));
    }

    private int estoqueDe(ProdutoResponse p) {
        return produtoRepository.findById(p.id()).orElseThrow().getEstoqueAtual();
    }
}
