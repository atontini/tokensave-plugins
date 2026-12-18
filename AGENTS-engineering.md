# TokenSave Plugins — engineering guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Cross-Platform Compatibility

Support the following platforms wherever the host agent and TokenSave Core support them:

- Linux.
- macOS.
- Windows.

Account for:

- Filesystem path separators.
- Paths containing spaces and Unicode characters.
- Executable extensions.
- Shell differences.
- Filesystem permissions.
- Environment variables.
- Case-sensitive and case-insensitive filesystems.
- Symbolic links.
- Git worktrees.
- Windows PowerShell compatibility.

Never assume that Bash, PowerShell or another specific shell is universally available.

## Error Handling

Errors must be actionable and understandable.

Distinguish between:

- TokenSave not installed.
- Unsupported TokenSave version.
- Unsupported agent version.
- Invalid configuration.
- Repository not initialized.
- Repository excluded.
- MCP server unavailable.
- Permission errors.
- Hook execution failures.
- Unsupported platform.

Avoid swallowing errors silently.

Expected failures must be handled gracefully.

Never expose sensitive information in error messages.

## Logging

- Use consistent log levels.
- Keep normal output concise.
- Provide verbose diagnostics when supported.
- Respect TokenSave debug and verbosity settings.
- Never log secrets.
- Keep diagnostic output separate from MCP protocol output.

Do not write debug messages to standard output when it is reserved for structured communication.

## Coding Standards

- Write clear, maintainable and self-explanatory code.
- Prefer simple solutions over unnecessary abstractions.
- Use descriptive names.
- Avoid magic numbers and duplicated constants.
- Keep functions focused on a single responsibility.
- Avoid global mutable state.
- Remove unused code and dependencies.
- Follow the target language's established conventions.
- Do not introduce unrelated refactoring.
- Add comments explaining non-obvious decisions rather than obvious code.

Use English for code, comments, commit messages and documentation.
