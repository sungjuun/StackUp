package stackup.auth;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.*;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.*;
import org.slf4j.*;
import org.springframework.web.filter.OncePerRequestFilter;

final class Traffic extends OncePerRequestFilter {
  private final Map<String, Integer> counts = new HashMap<>();
  private final InetAddress trustedProxy;
  private long minute;

  Traffic() {
    this("");
  }

  Traffic(String proxy) {
    trustedProxy = literal(proxy);
    if (!proxy.isBlank() && trustedProxy == null)
      throw new IllegalArgumentException("Invalid trusted proxy address");
  }

  private static InetAddress literal(String value) {
    if (value == null || value.length() > 45) return null;
    if (!(value.contains(":") && value.matches("[0-9a-fA-F:.]+"))
        && !value.matches("(?:[0-9]{1,3}\\.){3}[0-9]{1,3}")) return null;
    try {
      return InetAddress.getByName(value);
    } catch (UnknownHostException e) {
      return null;
    }
  }

  String clientAddress(HttpServletRequest request) {
    if (trustedProxy != null && trustedProxy.equals(literal(request.getRemoteAddr()))) {
      var headers = request.getHeaders("X-StackUp-Client-IP");
      if (headers.hasMoreElements()) {
        var forwarded = literal(headers.nextElement());
        if (forwarded != null && !headers.hasMoreElements()) return forwarded.getHostAddress();
      }
    }
    return request.getRemoteAddr();
  }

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
    boolean auth =
        path.equals("/api/login")
            || path.equals("/api/signup")
            || "POST".equals(r.getMethod())
                && path.startsWith("/api/account/")
                && (path.endsWith("/request")
                    || path.endsWith("/confirm")
                    || path.endsWith("/delete"));
    if (!allowed(clientAddress(r) + auth, auth ? 30 : 600)) {
      s.setStatus(429);
      s.setHeader("Retry-After", "60");
      return;
    }
    if (r.getContentLengthLong() > 65536) {
      s.setStatus(413);
      return;
    }
    if (path.equals("/api/login") && "POST".equals(r.getMethod())) {
      if (r.getQueryString() != null) {
        s.setStatus(400);
        return;
      }
      String password = r.getParameter("password");
      if (password == null
          || password.indexOf(0) >= 0
          || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
        s.setStatus(401);
        return;
      }
    }
    // A chunked JSON request may have no declared length. Bound it before MVC deserialization.
    if (r.getContentLengthLong() < 0
        && ("POST".equals(r.getMethod()) || "PUT".equals(r.getMethod()))
        && r.getContentType() != null
        && r.getContentType().toLowerCase(Locale.ROOT).contains("json")) {
      byte[] bytes = r.getInputStream().readNBytes(65537);
      if (bytes.length > 65536) {
        s.setStatus(413);
        return;
      }
      r =
          new HttpServletRequestWrapper(r) {
            @Override
            public ServletInputStream getInputStream() {
              return new ServletInputStream() {
                final ByteArrayInputStream input = new ByteArrayInputStream(bytes);

                public int read() {
                  return input.read();
                }

                public int read(byte[] b, int off, int len) {
                  return input.read(b, off, len);
                }

                public boolean isFinished() {
                  return input.available() == 0;
                }

                public boolean isReady() {
                  return true;
                }

                public void setReadListener(ReadListener listener) {
                  throw new UnsupportedOperationException();
                }
              };
            }
          };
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
