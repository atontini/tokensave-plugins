# TokenSave Plugins — architecture guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Repository Structure

```text
tokensave-plugins/
├── claude-code/
├── codex/
├── copilot/
├── pi/
├── cursor/
├── opencode/
├── shared/
├── docs/
├── tests/
├── .github/
│   └── workflows/
├── AGENTS.md
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

This structure is the intended target architecture. Do not create empty directories or placeholder implementations unnecessarily.

Each agent-specific directory may contain its own `AGENTS.md` with additional implementation instructions.

## Supported Agents

| Agent | Integration |
|---|---|
| Claude Code | Native plugin |
| OpenAI Codex | Native plugin |
| GitHub Copilot CLI | Native plugin |
| Pi | Native extension |
| Cursor | Native integration |
| OpenCode | Native plugin |

Before implementing an integration, verify the agent's current plugin capabilities against its official documentation.

Never assume that different agents support the same hooks, events, configuration formats or lifecycle mechanisms.

## Architecture

### TokenSave Core

TokenSave Core is responsible for:

- Repository indexing.
- Code parsing and analysis.
- Search and retrieval.
- Knowledge graph management.
- Storage and persistence.
- MCP server implementation.
- Repository synchronization.
- CLI commands and configuration.

### Plugins

Plugins are responsible for:

- Native plugin registration.
- MCP server configuration.
- Agent-specific lifecycle hooks.
- Agent-specific skills and instructions.
- TokenSave availability detection.
- CLI compatibility validation.
- Repository onboarding.
- Integration migration and cleanup.
- User-facing integration diagnostics.

Plugins must communicate with TokenSave Core through documented CLI commands and supported MCP interfaces.

Never access TokenSave's internal database or storage directly.

## Shared Functionality

Place reusable functionality inside `shared/` when it is genuinely compatible across multiple agents.

Examples include:

- TokenSave executable detection.
- Version compatibility checks.
- Repository detection.
- Configuration validation.
- Error handling conventions.
- Logging conventions.
- Cross-platform path handling.
- Integration migration logic.

Do not introduce abstractions before there is a demonstrated need for reuse.

Do not force a shared runtime dependency on agents whose native plugin mechanisms do not support it.

## Dependency Management

- Minimize external dependencies.
- Prefer standard libraries and native agent capabilities.
- Do not introduce Node.js, Python or another runtime unless required by the integration.
- Pin dependencies where appropriate.
- Commit dependency lockfiles when applicable.
- Never introduce unused dependencies.
- Document the reason for adding significant dependencies.
