# Tests

Tests use the Python standard library only (`unittest`), so they run on Linux, macOS and Windows without installing packages. Python is used only for tests; no plugin depends on it at runtime.

There are three exceptions:

- The Claude Code native binary: its Rust tests live beside it in [`claude-code/native/tests/`](../claude-code/native/tests/) and run with `cargo test --locked` from `claude-code/native/`.
- The OpenCode plugin is TypeScript loaded by OpenCode. Its tests use Node's built-in test runner with type stripping (Node 22.6+) and a fake `tokensave` script on `PATH`: `node --experimental-strip-types --test tests/opencode/plugin.test.mjs`.
- [`shared/npm-binary`](../shared/npm-binary/) is JavaScript, because it runs inside the npm packages that distribute the native binaries. Its tests use Node.js's built-in test runner and need no packages: `node --test tests/shared/npm-binary.test.js`.

Each plugin has its own folder, for example `tests/claude-code/`. Tests are grouped by how much of the real environment they use:

| Level | Needs | What it shows |
|---|---|---|
| Static | Nothing | Plugin files are well-formed and match the contract the plugin relies on |
| Host validation | The agent's CLI on `PATH` (e.g. `claude`) | The agent's own validator accepts the plugin |
| Smoke | `tokensave` on `PATH` | Hook commands run as declared against the real TokenSave CLI |
| End-to-end | A signed-in agent session | Not automated yet |

Tests whose tool is missing are skipped, not failed. Smoke tests run in temporary directories with an isolated `HOME`, and never read or write your real agent configuration.

```bash
python3 -m unittest discover -s tests/claude-code -p 'test_*.py' -v
```

## Codex

Build the native server with `cargo build --manifest-path codex/native/Cargo.toml --locked --target-dir target`, then put `target/debug` and Codex CLI 0.179.0 on `PATH` and run:

```bash
python3 -m unittest discover -s tests/codex -v
```

The tests use an isolated Codex home to exercise install, reinstall, legacy server precedence, removal, and MCP and skill discovery through Codex. They require no Codex account or model calls.
