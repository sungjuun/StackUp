package stackup.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
record AccountPolicy(
    @Value("${stackup.account.mail-enabled}") boolean mailEnabled,
    @Value("${stackup.account.require-protection}") boolean required) {
  AccountPolicy {
    if (required && !mailEnabled)
      throw new IllegalStateException("Account protection requires account mail");
  }
}
