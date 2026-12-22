# TokenSave for Codex

The TokenSave plugin registers a local MCP server and a `code-exploration` skill through the Codex plugin manager. Use the skill to find implementations, follow call relationships, and read relevant source from an indexed repository.

## Install the preview

Use Codex CLI 0.179.0, Git, and the Rust toolchain pinned in [`native/rust-toolchain.toml`](native/rust-toolchain.toml). Building the native server requires the C/C++ toolchain for your platform and CMake. The preview targets Linux, macOS, and Windows. The plugin version is in [the manifest](.codex-plugin/plugin.json), and the compatible Core and MCP versions are pinned in [Cargo.toml](native/Cargo.toml). The server works without the TokenSave CLI.

From a clone of this repository, run:

```sh
cd codex/native
cargo install --path . --locked
cd ../..
codex plugin marketplace add .
codex plugin add tokensave@tokensave
```

Ensure Cargo's binary directory (`~/.cargo/bin` by default) is on the `PATH` that Codex inherits. `codex mcp list` should show one enabled `tokensave` server with the command `tokensave-codex`. Start a new Codex session from your project. Invoke `$tokensave:code-exploration` to find a function or its callers.

If Codex reports a missing MCP executable, check the native installation and `PATH`, then start a new session. Codex's filesystem tools are available when the server or an index is unavailable.

## Existing installations

Check `codex mcp get tokensave` before switching. Codex gives a directly configured `tokensave` server precedence over the same name supplied by the plugin. To replace a legacy TokenSave CLI integration, review `tokensave uninstall --agent codex --dry-run --keep-git-hooks`, then run the same command without `--dry-run` if you want to proceed. For a project-scoped install, run both commands from that project with `--local`. This migration is optional and preserves indexes. Reinstall the legacy integration with `tokensave install --agent codex` if you switch back, adding `--local` for project scope.

## Indexing and limitations

The server uses the shared TokenSave MCP startup code to discover existing indexes, including linked worktrees, and respects TokenSave's filesystem watcher setting. Startup opens existing indexes. To create an index, start a session in the Git worktree and ask Codex to call `tokensave_init` with the project path. For a server started before that index existed, pass `graph_root` on subsequent queries or restart the session. Codex controls plugin availability and tool approval. The native MCP server has the local permissions of the Codex process and uses TokenSave's project authorization for lifecycle writes.

This preview targets local Codex CLI sessions. Marketplace installation registers the plugin and skill, and the native server is built separately. Desktop and remote environments have not been verified. This plugin uses skill guidance and ships without lifecycle hooks or a session receipt. Automatic server distribution and full Lite parity are tracked in [#20](https://github.com/tokensave-dev/tokensave-plugins/issues/20) and [#18](https://github.com/tokensave-dev/tokensave-plugins/issues/18).

## Update or remove

Update your clone, rerun `cargo install --path . --locked` from `codex/native`, and rerun `codex plugin add tokensave@tokensave` from the repository root. Start a new Codex session to load the updated plugin.

Remove the plugin with `codex plugin remove tokensave@tokensave`. To remove the local marketplace or the separately installed server, use `codex plugin marketplace remove tokensave` or `cargo uninstall tokensave-codex`, respectively. Your TokenSave project indexes remain on disk.
