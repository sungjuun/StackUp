const config = {
  devIndicators: false,
  // Keep next dev from recreating the previously removed AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  outputFileTracingIncludes: { "/*": ["./articles/*.md"] },
};

export default config;

