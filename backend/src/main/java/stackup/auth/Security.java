package stackup.auth;

import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.session.*;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.session.HttpSessionEventPublisher;

@Configuration
public class Security {
  static final class Identity extends User {
    private static final long serialVersionUID = 1L;
    final long version;

    Identity(Account account) {
      super(
          account.id.toString(),
          account.hash,
          AuthorityUtils.createAuthorityList("ROLE_" + account.role));
      version = account.credentialVersion;
    }
  }

  @Bean
  SessionRegistry sessionRegistry() {
    return new SessionRegistryImpl();
  }

  @Bean
  HttpSessionEventPublisher sessionEvents() {
    return new HttpSessionEventPublisher();
  }

  @Bean
  PasswordEncoder encoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  UserDetailsService identities(Accounts users) {
    return name -> {
      Account a =
          users
              .findByEmail(Accounts.normalize(name))
              .orElseThrow(() -> new UsernameNotFoundException("unknown"));
      return new Identity(a);
    };
  }

  @Bean
  SecurityFilterChain chain(
      HttpSecurity http,
      Accounts users,
      AccountPolicy policy,
      SessionRegistry sessions,
      org.springframework.core.env.Environment environment)
      throws Exception {
    return http.addFilterBefore(
            new Traffic(environment.getProperty("stackup.account.trusted-proxy", "")),
            CsrfFilter.class)
        .addFilterAfter(new SessionGate(users, sessions), CsrfFilter.class)
        .authorizeHttpRequests(
            a ->
                a.requestMatchers(
                        HttpMethod.GET,
                        "/api/csrf",
                        "/api/me",
                        "/api/catalog",
                        "/api/catalog/categories",
                        "/api/catalog/tags",
                        "/actuator/health",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**")
                    .permitAll()
                    .requestMatchers(
                        HttpMethod.POST,
                        "/api/signup",
                        "/api/login",
                        "/api/account/reset/request",
                        "/api/account/reset/confirm")
                    .permitAll()
                    .requestMatchers("/api/account/**", "/api/me")
                    .authenticated()
                    .requestMatchers("/api/admin/**")
                    .access(
                        (authentication, context) -> {
                          var auth = authentication.get();
                          var request = context.getRequest();
                          var account = (Account) request.getAttribute(SessionGate.ACCOUNT);
                          return new AuthorizationDecision(
                              account != null
                                  && account.role.equals("ADMIN")
                                  && auth.getAuthorities().stream()
                                      .anyMatch(g -> g.getAuthority().equals("ROLE_ADMIN"))
                                  && (!policy.required()
                                      || account.emailVerifiedAt != null
                                          && AccountSessions.adminVerified(
                                              request.getSession(false))));
                        })
                    .requestMatchers("/api/**")
                    .access(
                        (authentication, context) -> {
                          var account =
                              (Account) context.getRequest().getAttribute(SessionGate.ACCOUNT);
                          return new AuthorizationDecision(
                              account != null
                                  && (!policy.required() || account.emailVerifiedAt != null));
                        })
                    .anyRequest()
                    .denyAll())
        .requestCache(c -> c.disable())
        .exceptionHandling(
            e ->
                e.authenticationEntryPoint((r, s, x) -> s.setStatus(401))
                    .accessDeniedHandler((r, s, x) -> s.setStatus(403)))
        .formLogin(
            f ->
                f.loginProcessingUrl("/api/login")
                    .usernameParameter("email")
                    .successHandler(
                        (r, s, a) -> {
                          var session = r.getSession();
                          AccountSessions.clearAdmin(session);
                          sessions.registerNewSession(session.getId(), a.getName());
                          s.setStatus(204);
                        })
                    .failureHandler((r, s, e) -> s.setStatus(401)))
        .logout(
            l ->
                l.logoutUrl("/api/logout")
                    .deleteCookies("JSESSIONID")
                    .logoutSuccessHandler((r, s, a) -> s.setStatus(204)))
        .build();
  }
}
