package stackup.learning;

import jakarta.validation.constraints.*;
import java.net.URI;
import java.util.*;

public record Content(
    @NotBlank @Size(max = 100) String title,
    @NotBlank @Size(max = 180) String summary,
    @Min(1) @Max(10) int minutes,
    @Pattern(regexp = "입문|초급|중급") @NotNull String level,
    @NotBlank @Size(max = 3000) String concept,
    @NotBlank @Size(max = 2000) String example,
    @NotBlank @Size(max = 1000) String caution,
    @NotBlank @Size(max = 500) String source,
    @Pattern(regexp = "SINGLE|OX|OUTPUT|COMMAND") @NotNull String kind,
    @NotBlank @Size(max = 1200) String question,
    @NotNull @Size(max = 6) List<@NotBlank @Size(max = 300) String> options,
    @NotBlank @Size(max = 300) String answer,
    @NotBlank @Size(max = 1500) String explanation,
    @NotNull @Size(max = 6) List<@NotBlank @Size(max = 500) String> reasons) {
  public boolean choice() {
    return kind.equals("OX") || kind.equals("SINGLE");
  }

  public void check() {
    if (List.of(title, summary, concept, example, caution, source, question, answer, explanation)
            .stream()
            .anyMatch(s -> s.indexOf(0) >= 0)
        || options.stream().anyMatch(s -> s.indexOf(0) >= 0)
        || reasons.stream().anyMatch(s -> s.indexOf(0) >= 0)) throw new IllegalArgumentException();
    URI link = URI.create(source);
    if (!"https".equals(link.getScheme()) || link.getHost() == null || link.getUserInfo() != null)
      throw new IllegalArgumentException();
    if (!answer.equals(answer.strip()) || options.stream().anyMatch(o -> !o.equals(o.strip())))
      throw new IllegalArgumentException();
    if (choice()) {
      if (options.size() < 2
          || new HashSet<>(options).size() != options.size()
          || !options.contains(answer)
          || reasons.size() != options.size()) throw new IllegalArgumentException();
      if (kind.equals("OX") && !options.equals(List.of("O", "X")))
        throw new IllegalArgumentException();
    } else if (!options.isEmpty() || !reasons.isEmpty()) throw new IllegalArgumentException();
  }

  public boolean grade(String input) {
    if (choice() && !options.contains(input)) throw new IllegalArgumentException();
    return answer.equals(input.strip());
  }
}
