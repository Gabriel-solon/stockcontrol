package br.com.stockcontrol.fornecedor;

import java.util.Locale;

/** Validação de CNPJ, inclusive o formato alfanumérico (letras nas 12 primeiras posições). */
public final class Cnpj {

    private Cnpj() {
    }

    /** Remove a pontuação. Devolve null se não sobrar nada. */
    public static String limpar(String valor) {
        if (valor == null) {
            return null;
        }
        String limpo = valor.replaceAll("[.\\-/\\s]", "").toUpperCase(Locale.ROOT);
        return limpo.isEmpty() ? null : limpo;
    }

    public static boolean valido(String cnpj) {
        if (!cnpj.matches("[0-9A-Z]{12}[0-9]{2}") || cnpj.chars().distinct().count() == 1) {
            return false;
        }
        return digito(cnpj, 12) == cnpj.charAt(12) - '0' && digito(cnpj, 13) == cnpj.charAt(13) - '0';
    }

    private static int digito(String cnpj, int tamanho) {
        int soma = 0;
        int peso = 2;
        for (int i = tamanho - 1; i >= 0; i--) {
            soma += (cnpj.charAt(i) - '0') * peso;   // letras valem o código ASCII menos 48
            peso = peso == 9 ? 2 : peso + 1;
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
