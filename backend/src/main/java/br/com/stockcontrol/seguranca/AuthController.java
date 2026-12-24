package br.com.stockcontrol.seguranca;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(@NotBlank(message = "Informe o e-mail.") String email,
                               @NotBlank(message = "Informe a senha.") String senha) {
    }

    public record LoginResponse(String token, String nome) {
    }

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final JwtEncoder jwt;
    private final Duration validade;

    public AuthController(UsuarioRepository usuarios, PasswordEncoder senhas, JwtEncoder jwt,
                          @Value("${app.jwt.validade-horas}") long validadeHoras) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.jwt = jwt;
        this.validade = Duration.ofHours(validadeHoras);
    }

    @PostMapping("/login")
    LoginResponse login(@Valid @RequestBody LoginRequest dados) {
        // a mesma mensagem nos dois casos, para não revelar quais e-mails existem
        Usuario usuario = usuarios.findByEmailIgnoreCase(dados.email().trim())
                .filter(Usuario::isAtivo)
                .filter(u -> senhas.matches(dados.senha(), u.getSenhaHash()))
                .orElseThrow(() -> new BadCredentialsException("E-mail ou senha incorretos."));

        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(usuario.getId().toString())
                .issuedAt(agora)
                .expiresAt(agora.plus(validade))
                .build();
        JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwt.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();
        return new LoginResponse(token, usuario.getNome());
    }
}
