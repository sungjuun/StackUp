package stackup.auth;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;

class TrafficTest {
  @Test
  void acceptsOnlyOneLiteralAddressFromTheConfiguredPeer() {
    Traffic filter = new Traffic("192.0.2.10");
    var request = new MockHttpServletRequest();
    request.setRemoteAddr("192.0.2.11");
    request.addHeader("X-StackUp-Client-IP", "198.51.100.22");
    assertEquals("192.0.2.11", filter.clientAddress(request));
    request.setRemoteAddr("192.0.2.10");
    assertEquals("198.51.100.22", filter.clientAddress(request));
    request.addHeader("X-StackUp-Client-IP", "198.51.100.23");
    assertEquals("192.0.2.10", filter.clientAddress(request));
    var malformed = new MockHttpServletRequest();
    malformed.setRemoteAddr("192.0.2.10");
    malformed.addHeader("X-StackUp-Client-IP", "198.51.100.22, 198.51.100.23");
    assertEquals("192.0.2.10", filter.clientAddress(malformed));
  }

  @Test
  void throttlesAuthenticationSeparatelyAndIgnoresSpoofedForwarding() throws Exception {
    Traffic filter = new Traffic();
    boolean blocked = false;
    // Allow for crossing one fixed-minute boundary during the test.
    for (int i = 0; i < 61; i++) {
      var request = new MockHttpServletRequest("POST", "/api/signup");
      request.setServletPath("/api/signup");
      request.addHeader("X-Forwarded-For", "192.0.2." + i);
      var response = new MockHttpServletResponse();
      filter.doFilter(request, response, (r, s) -> {});
      if (response.getStatus() == 429) {
        assertTrue(i >= 30);
        assertNotNull(response.getHeader("Retry-After"));
        blocked = true;
        break;
      }
      assertEquals(200, response.getStatus());
    }
    assertTrue(blocked);
    var read = new MockHttpServletRequest("GET", "/api/catalog");
    read.setServletPath("/api/catalog");
    var response = new MockHttpServletResponse();
    filter.doFilter(read, response, (r, s) -> {});
    assertEquals(200, response.getStatus());
    assertNotNull(response.getHeader("X-Request-Id"));
  }
}
