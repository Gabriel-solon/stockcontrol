package br.com.stockcontrol.comum;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PeriodoTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 3, 31);

    @Test
    void padraoSaoOsUltimos30Dias() {
        assertEquals(new Periodo(LocalDate.of(2026, 3, 2), HOJE), Periodo.ouUltimos30Dias(null, null, HOJE));
    }

    @Test
    void periodoAnteriorTemAMesmaDuracao() {
        Periodo anterior = Periodo.ouUltimos30Dias(null, null, HOJE).anterior();
        assertEquals(new Periodo(LocalDate.of(2026, 1, 31), LocalDate.of(2026, 3, 1)), anterior);
    }

    @Test
    void recusaDatasInvertidas() {
        assertThrows(RegraNegocioException.class, () -> new Periodo(HOJE, HOJE.minusDays(1)));
    }
}
