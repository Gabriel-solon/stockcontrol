package br.com.stockcontrol.comum;

import java.time.LocalDate;

/** Intervalo de datas com as duas pontas incluídas. */
public record Periodo(LocalDate de, LocalDate ate) {

    public Periodo {
        if (de.isAfter(ate)) {
            throw new RegraNegocioException("A data inicial não pode ser depois da data final.");
        }
        if (de.plusYears(2).isBefore(ate)) {
            throw new RegraNegocioException("Escolha um período de até 2 anos.");
        }
    }

    /** Sem datas informadas, usa os últimos 30 dias, contando hoje. */
    public static Periodo ouUltimos30Dias(LocalDate de, LocalDate ate, LocalDate hoje) {
        LocalDate fim = ate != null ? ate : hoje;
        return new Periodo(de != null ? de : fim.minusDays(29), fim);
    }

    /** Período de mesma duração imediatamente anterior, usado nas comparações. */
    public Periodo anterior() {
        long dias = ate.toEpochDay() - de.toEpochDay() + 1;
        return new Periodo(de.minusDays(dias), de.minusDays(1));
    }
}
