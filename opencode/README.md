# TokenSave plugin for OpenCode

A native OpenCode plugin that redirects native code-symbol searches to the [TokenSave](https://github.com/tokensave-dev/tokensave-cli) MCP tools. It holds no TokenSave logic: before a native `grep`, `glob`, `bash` (OpenCode 1) or `shell` (OpenCode 2) call, it asks the TokenSave CLI and blocks the call when the CLI says the search belongs in `tokensave_search` or `tokensave_files`.

| OpenCode | Entry point | Hook |
|---|---|---|
| 2.x | `setup(ctx)` | `ctx.tool.hook("execute.before")` |
| 1.18.29 and newer | `server(input)` | `"tool.execute.before"` |

Version: see [`package.json`](package.json).

## Requirements

- The `tokensave` executable on `PATH`, with the `hook-opencode-pre-tool-use` command ([tokensave-cli#1447](https://github.com/tokensave-dev/tokensave-cli/issues/1447), not released yet). The plugin never downloads or installs it.
- The TokenSave MCP server and rules registered with `tokensave install --agent opencode`. The plugin does not register them, so the two setups never duplicate each other.
- A project indexed with `tokensave init`. Outside an indexed project the CLI lets every call through.

## Install

Until the package is published, copy the single plugin file into an OpenCode plugin directory, which OpenCode loads automatically:

```bash
# Global
mkdir -p ~/.config/opencode/plugins
cp opencode/tokensave-guardrail.ts ~/.config/opencode/plugins/

# One project
mkdir -p .opencode/plugins
cp opencode/tokensave-guardrail.ts .opencode/plugins/
```

Start a new OpenCode session. `tokensave doctor --agent opencode` reports the plugin as installed.

## Uninstall

Delete the copied `tokensave-guardrail.ts`. The `tokensave` executable, its settings and your indexes are kept.

## Behaviour

- **Guarded tools.** Only native `grep`, `glob`, `bash` and `shell` calls are sent to the CLI. MCP tools, `read`, `edit` and every other tool pass without starting a process.
- **Probe.** On the first guarded call the plugin runs `tokensave hook-opencode-pre-tool-use` once with `{}`. If that does not exit 0 (TokenSave missing, or a CLI without the command, which also exits 2 for an unknown subcommand), the guardrail stays off for the session.
- **Relay.** The plugin sends `{ tool, args, cwd, session_id }` as JSON on stdin, with `tokensave` started from `PATH` with an argument list and no shell. Exit 2 blocks the call with the CLI's reason; any other outcome lets it through.
- **Fail open.** A relay that cannot start or runs longer than 10 seconds lets the call through.
- **Opt-out.** `TOKENSAVE_DISABLE_GREP_HOOK=1` in the environment that launches OpenCode turns the redirect off in the CLI.

## Known limitations

- **Not tested in a real OpenCode session yet.** The tests exercise both entry points against the OpenCode plugin contract (`@opencode/plugin` 2.5.1 types and the V1 migration guide) and the real CLI decision, not a running OpenCode.
- **OpenCode 1 before 1.18.29** cannot load an object default export.
- **Subagent tool calls** may not reach plugin hooks in OpenCode 1 ([anomalyco/opencode#5894](https://github.com/anomalyco/opencode/issues/5894)).
- **Hidden CLI command.** `hook-opencode-pre-tool-use` is hidden in `tokensave --help` and not yet a documented stable interface ([tokensave-cli#1340](https://github.com/tokensave-dev/tokensave-cli/issues/1340)).
- **Windows** relay behaviour is untested; CI runs only the fail-open tests there.
- **Not published.** There is no npm package or `opencode/v*` release yet.

## Development

```bash
node --experimental-strip-types --test tests/opencode/plugin.test.mjs   # Node 22.6+
```

See [`tests/README.md`](../tests/README.md) for the test levels.
