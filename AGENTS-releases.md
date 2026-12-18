# TokenSave Plugins — releases guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Versioning

Each plugin follows Semantic Versioning independently of TokenSave Core.

Release tags follow this convention:

```text
claude-code/v1.0.0
codex/v1.0.0
copilot/v1.0.0
pi/v1.0.0
cursor/v1.0.0
opencode/v1.0.0
```

Each plugin must document:

- Its current version.
- Supported TokenSave CLI versions.
- Supported agent versions.
- Supported platforms.
- Known limitations.
- Breaking changes.
- Migration requirements.

Do not manually duplicate version information across multiple files when it can be generated from a single source of truth.

### Changelog and releases

- Record every user-visible change in [`CHANGELOG.md`](CHANGELOG.md) under
  `## [Unreleased]`, in the same pull request as the change.
- When releasing a plugin, move its entries into a new section titled with the
  plugin and version (for example `## [claude-code 0.1.0] - 2026-12-20`) before
  tagging.
- In the same release, update the latest plugins changelog on
  [tokensave.dev/changelog](https://tokensave.dev/changelog/): open a pull
  request in [tokensave-dev/tokensave-dev.github.io](https://github.com/tokensave-dev/tokensave-dev.github.io)
  that replaces `src/content/changelog/plugins.md` with the new section and sets
  its `version`, `date` and `releaseUrl` front matter. Follow the "Changelog"
  section of that repository's `AGENTS.md`.

## Announcing changes

When a change in this repository is worth announcing, make sure it reaches the
blog on [tokensave.dev](https://tokensave.dev/blog/).

**Worth announcing:** a release (stable or release candidate); a new
user-visible feature, command, MCP tool, supported language or agent
integration; a breaking change, deprecation or removal; a security fix; a
notable performance or benchmark result. **Not worth announcing:** refactors,
CI and build changes, dependency bumps, internal tests, typo fixes.

1. **Open an issue in the website repository**,
   [tokensave-dev/tokensave-dev.github.io](https://github.com/tokensave-dev/tokensave-dev.github.io),
   labelled `blog` and titled `Blog post: <topic>`. Check for an existing one
   first (`gh issue list -R tokensave-dev/tokensave-dev.github.io --label blog`) and
   add a comment to it instead of opening a duplicate. In the body, say what
   changed, why it matters to users, the versions involved, whether it is
   released yet, and link the pull requests, releases and docs pages.
2. **If the change affects the technical documentation**, also open an issue in
   [tokensave-dev/tokensave-docs](https://github.com/tokensave-dev/tokensave-docs)
   that lists the pages to update.
3. **Write the blog post**: open a pull request in the website repository that adds
   `src/content/blog/<slug>.md` and closes the issue. Follow the "Blog posts"
   section of that repository's `AGENTS.md`.

Announce only what is merged or released. For work that has not shipped yet,
open the issue now (step 1) and write the post (step 3) when it ships. Open
the issue when you open the pull request for the change, and link the two.
