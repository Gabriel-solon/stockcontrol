package br.com.stockcontrol.fornecedor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class CnpjTest {

    @Test
    void aceitaNumericoEAlfanumerico() {
        assertTrue(Cnpj.valido("11222333000181"));
        assertTrue(Cnpj.valido("12ABC34501DE35"));
    }

    @Test
    void recusaDigitoErradoRepetidoOuIncompleto() {
        assertFalse(Cnpj.valido("11222333000182"));
        assertFalse(Cnpj.valido("00000000000000"));
        assertFalse(Cnpj.valido("1122233300018"));
    }

    @Test
    void limpaAPontuacao() {
        assertEquals("12ABC34501DE35", Cnpj.limpar("12.abc.345/01DE-35"));
        assertNull(Cnpj.limpar("  "));
    }
}
