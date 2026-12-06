package stackup.auth;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.slf4j.*;
import org.springframework.web.filter.OncePerRequestFilter;

final class Traffic extends OncePerRequestFilter {
  private final Map<String, Integer> counts = new HashMap<>();
  private long minute;

  private synchronized boolean allowed(String key, int limit) {
    long now = System.currentTimeMillis() / 60000;
    if (now != minute) {
      minute = now;
      counts.clear();
    }
    return counts.merge(key, 1, Integer::sum) <= limit;
  }

  protected void doFilterInternal(HttpServletRequest r, HttpServletResponse s, FilterChain chain)
      throws IOException, ServletException {
    String id = UUID.randomUUID().toString();
    s.setHeader("X-Request-Id", id);
    s.setHeader("Cache-Control", "no-store");
    String path = r.getServletPath();
    boolean auth = path.equals("/api/login") || path.equals("/api/signup");
    if (!allowed(r.getRemoteAddr() + auth, auth ? 30 : 600)) {
      s.setStatus(429);
      s.setHeader("Retry-After", "60");
      return;
    }
    if (r.getContentLengthLong() > 65536) {
      s.setStatus(413);
      return;
    }
    long start = System.nanoTime();
    try {
      chain.doFilter(r, s);
    } finally {
      LoggerFactory.getLogger(Traffic.class)
          .info(
              "requestId={} method={} status={} ms={}",
              id,
              r.getMethod(),
              s.getStatus(),
              (System.nanoTime() - start) / 1000000);
    }
  }
}
