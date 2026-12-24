package br.com.stockcontrol.seguranca;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria o usuário definido em ADMIN_EMAIL e ADMIN_SENHA se ele ainda não existir. */
@Component
public class AdminInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final String nome;
    private final String email;
    private final String senha;

    public AdminInicial(UsuarioRepository usuarios, PasswordEncoder senhas,
                        @Value("${app.admin.nome}") String nome,
                        @Value("${app.admin.email}") String email,
                        @Value("${app.admin.senha}") String senha) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.nome = nome;
        this.email = email;
        this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || senha.isBlank()) {
            if (usuarios.count() == 0) {
                log.warn("Nenhum usuário cadastrado. Defina ADMIN_EMAIL e ADMIN_SENHA e reinicie a API.");
            }
            return;
        }
        if (usuarios.findByEmailIgnoreCase(email).isEmpty()) {
            usuarios.save(new Usuario(nome, email, senhas.encode(senha)));
            log.info("Usuário {} criado.", email);
        }
    }
}
