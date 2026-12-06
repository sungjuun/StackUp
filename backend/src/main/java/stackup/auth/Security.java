package stackup.auth;

import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;

@Configuration
public class Security {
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
      return User.withUsername(a.id.toString()).password(a.hash).roles(a.role).build();
    };
  }

  @Bean
  SecurityFilterChain chain(HttpSecurity http, Accounts users) throws Exception {
    return http.addFilterBefore(new Traffic(), CsrfFilter.class)
        .authorizeHttpRequests(
            a ->
                a.requestMatchers(
                        HttpMethod.GET,
                        "/api/csrf",
                        "/api/me",
                        "/api/catalog",
                        "/api/catalog/categories",
                        "/actuator/health",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/signup", "/api/login")
                    .permitAll()
                    .requestMatchers("/api/admin/**")
                    .access(
                        (authentication, context) -> {
                          var auth = authentication.get();
                          boolean granted =
                              auth.getAuthorities().stream()
                                      .anyMatch(grant -> grant.getAuthority().equals("ROLE_ADMIN"))
                                  && users
                                      .findById(Long.valueOf(auth.getName()))
                                      .map(account -> account.role.equals("ADMIN"))
                                      .orElse(false);
                          return new org.springframework.security.authorization
                              .AuthorizationDecision(granted);
                        })
                    .requestMatchers("/api/**")
                    .authenticated()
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
                    .successHandler((r, s, a) -> s.setStatus(204))
                    .failureHandler((r, s, e) -> s.setStatus(401)))
        .logout(
            l ->
                l.logoutUrl("/api/logout")
                    .deleteCookies("JSESSIONID")
                    .logoutSuccessHandler((r, s, a) -> s.setStatus(204)))
        .build();
  }
}
