package br.com.stockcontrol.seguranca;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** Usuário da requisição atual, para registrar quem fez cada venda e movimentação. */
@Component
public class UsuarioLogado {

    private final UsuarioRepository usuarios;

    public UsuarioLogado(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public Usuario referencia() {
        Jwt jwt = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return usuarios.getReferenceById(Long.valueOf(jwt.getSubject()));
    }
}
