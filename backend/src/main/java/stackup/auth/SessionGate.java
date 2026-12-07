package stackup.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.web.filter.OncePerRequestFilter;

final class SessionGate extends OncePerRequestFilter {
  static final String ACCOUNT = SessionGate.class.getName() + ".account";
  private final Accounts users;
  private final SessionRegistry sessions;

  SessionGate(Accounts users, SessionRegistry sessions) {
    this.users = users;
    this.sessions = sessions;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    var context = SecurityContextHolder.getContext();
    var auth = context.getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof Security.Identity identity) {
      var session = request.getSession(false);
      var info = session == null ? null : sessions.getSessionInformation(session.getId());
      var account =
          info == null || info.isExpired()
              ? null
              : users.findById(Long.valueOf(identity.getUsername())).orElse(null);
      if (account == null || account.credentialVersion != identity.version) {
        context.setAuthentication(null);
        if (session != null) session.invalidate();
      } else {
        info.refreshLastRequest();
        request.setAttribute(ACCOUNT, account);
      }
    }
    chain.doFilter(request, response);
  }
}
