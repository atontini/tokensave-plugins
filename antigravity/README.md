# TokenSave for Google Antigravity

This local preview bundles TokenSave's stdio MCP registration, repository exploration rules, and the `/tokensave-code-exploration` skill. Antigravity manages these components as one plugin, so users can install, disable, and remove them together. The server links `tokensave-mcp` and works without the TokenSave CLI at runtime.

## Install

Use Antigravity CLI 1.6.1 and the Rust toolchain pinned in [`native/rust-toolchain.toml`](native/rust-toolchain.toml). The source build requires a C/C++ toolchain and CMake. The plugin version is in [`plugin.json`](plugin.json), and [`native/Cargo.toml`](native/Cargo.toml) pins the matching Core and MCP libraries.

From a clone of the plugin repository:

```sh
cd antigravity/native
cargo install --path . --locked
cd ../..
agy plugin validate --strict ./antigravity
agy plugin install ./antigravity
agy plugin list
```

Ensure the Cargo bin directory is on the `PATH` that Antigravity inherits. Start a new Antigravity CLI session in your project and use `/tokensave-code-exploration`. Antigravity namespaces the bundled `graph` server as `tokensave_graph`. The plugin manager shows it under the plugin's MCP components. If TokenSave asks for a project, pass the absolute path to the indexed checkout in `graph_root`.

The shared server opens existing indexes at startup. It respects TokenSave's watcher and server opt-out settings. The stable native build uses the stable index layout. Prerelease CLI builds can keep their indexes under a separate beta state directory. To create an index, explicitly call `tokensave_init` from an authorized MCP workspace or initialize it with a compatible stable TokenSave CLI and restart the session. The rules prefer TokenSave when the graph is available and allow Antigravity's normal search tools in other cases. This preview uses guidance without an enforcement hook. The legacy integration's search guardrail and session accounting remain available through the CLI-managed setup.

## Migrate and roll back

Use one TokenSave integration in a session. The legacy `tokensave` registration and the plugin's `tokensave_graph` registration have different names, so both can load. Before enabling the plugin in a legacy setup, review `tokensave uninstall --agent antigravity --dry-run --keep-git-hooks`. Run it without `--dry-run` if you want to migrate. Use `--local` for project-scoped legacy integrations and repeat the check for other affected workspaces. This preserves project indexes and permits reinstalling the previous integration with `tokensave install --agent antigravity`.

Use `agy plugin disable tokensave` to pause the preview, or `agy plugin uninstall tokensave` to remove it. Start a fresh session to pick up the change. Remove the separately installed binary with `cargo uninstall tokensave-antigravity` if desired. Neither uninstall command removes your TokenSave indexes. To upgrade, update your clone, rerun the native build and `agy plugin install ./antigravity`, then start a new session.

Verified with Antigravity CLI 1.6.1 on Linux, including the plugin lifecycle and MCP tool discovery in a real local session. Model-selected tool calls remain unverified. Workspace-specific installation, macOS and Windows hosts, Antigravity App and IDE, and Remote Agents remain outside this verification. This preview is distributed from a source checkout, and Marketplace submission is a separate step. See [Google's plugin authoring guide](https://antigravity.google/docs/build-plugins/).

## Development tests

From the repository root, build the native server with `cargo build --manifest-path antigravity/native/Cargo.toml --locked --target-dir target`, then put `target/debug` on `PATH` and run:

```bash
python3 -m unittest discover -s tests/antigravity -v
```

The tests check the installed component paths and stdio MCP tool discovery. With `agy` 1.6.1 on `PATH` they also validate the package and test install, upgrade, disable, enable, and uninstall in an isolated profile.
