# TokenSave Plugins — integration guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Configuration

- Use native agent configuration mechanisms whenever available.
- Never silently overwrite existing user configuration.
- Preserve unrelated MCP servers, hooks and settings.
- Configuration changes must be idempotent.
- Avoid duplicate configuration entries.
- Validate configuration before applying changes.
- Never hardcode user-specific paths.
- Centralize configuration keys, default values and constants in a dedicated location for each implementation or shared module.

Respect existing TokenSave repository configuration.

Do not introduce plugin-specific configuration options when an equivalent TokenSave Core option already exists.

## Installation

The preferred installation flow is:

1. Install TokenSave Core through a supported distribution channel.
2. Install the plugin through the agent's native plugin manager.
3. Detect and validate the TokenSave executable.
4. Register the required integration components.
5. Verify the integration.

Plugins must not silently download or install executables.

If TokenSave Core is missing, provide clear installation instructions.

If the installed version is incompatible, explain the required version and how to upgrade.

## Migration

Existing users may have installed integrations through `tokensave install`.

Plugins must account for:

- Existing MCP server registrations.
- Existing lifecycle hooks.
- Existing agent instructions.
- Existing TokenSave configurations.
- Existing repository indexes.

Never register duplicate hooks or MCP servers.

Migration must be explicit, safe and reversible.

Do not remove legacy integrations without user consent.

## Uninstallation

Uninstallation must:

- Remove only resources owned by the plugin.
- Preserve unrelated agent configurations.
- Preserve TokenSave Core.
- Preserve repository indexes.
- Preserve user-defined TokenSave settings.
- Leave the agent in a functional state.

Uninstallation must never purge TokenSave data unless explicitly requested through a supported TokenSave Core operation.

## Repository Initialization

Plugins should detect whether the active Git repository has been initialized by TokenSave.

Respect the user's existing initialization preferences and excluded repositories.

- Never automatically index a repository against the user's preferences.
- Never repeatedly prompt for an excluded repository.
- Respect repository-level exclusions.
- Do not override global TokenSave settings.
- Handle Git worktrees and nested repositories correctly.
- Avoid duplicate or concurrent initialization operations.

Use supported TokenSave Core functionality rather than implementing independent repository tracking.

## Search Integration

When TokenSave is available and the repository is indexed:

- Prefer `tokensave_search` for repository exploration.
- Use TokenSave tools for symbol discovery and code understanding.
- Avoid unnecessary full-file reads.
- Avoid unrestricted filesystem searches when TokenSave can provide equivalent results.
- Respect repository indexing exclusions.

If TokenSave is unavailable, uninitialized or unable to provide the required information, allow an appropriate fallback.

Search enforcement must never prevent legitimate operations or leave the agent unable to complete a task.

Do not block text searches outside the indexed repository.

## Hooks

- Use official lifecycle events supported by the target agent.
- Keep hook execution fast.
- Avoid blocking agent startup unnecessarily.
- Prevent recursive hook execution.
- Handle timeouts gracefully.
- Avoid redundant synchronization operations.
- Handle concurrent agent sessions safely.
- Never assume that all agents expose equivalent hook events.
- Validate hook input before processing it.

Hook failures must not crash or indefinitely block the host agent.
