# TokenSave Plugins — github guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Issues and Pull Requests

Before starting an implementation:

1. Review the relevant issue.
2. Check for related issues and pull requests.
3. Inspect the existing implementation.
4. Verify official agent documentation.
5. Identify reusable functionality.
6. Implement the smallest complete solution.
7. Run relevant validation.
8. Update documentation.

Pull requests should include:

- A clear description of the problem.
- A description of the implementation.
- Related issues.
- Compatibility considerations.
- Tests performed.
- Known limitations.
- Migration instructions when necessary.

Use GitHub closing keywords when a pull request fully resolves an issue.

Do not close partially implemented issues prematurely.

## Organization-wide GitHub issue label colors

When creating, applying or maintaining issue labels in any `tokensave-dev`
repository, use the same label names and colors throughout the organization.

| Canonical label | Color (hex) | Meaning |
| --- | --- | --- |
| `P0-critical` | `#8B0000` | Critical, release-blocking or urgent |
| `P1-high` | `#B60205` | High priority |
| `P2-medium` | `#FBCA04` | Medium priority |
| `P3-low` | `#0E8A16` | Low priority |
| `pending-verification` | `#BFD4F2` | Awaiting reporter feedback or reproduction |

- Apply one canonical priority label to each open issue based on evidence,
  impact and urgency. Keep type and topic labels (such as `bug`,
  `enhancement`, `performance`, `database` and `testing`) separate.
- Check existing label names and hex colors before applying or creating them.
  If a shared label is missing, create it with its standardized color instead
  of allowing GitHub to create a gray label implicitly. If its color differs,
  correct the existing label in place; preserve descriptions and assignments.
- Treat `P0` and `priority: medium` as legacy names: if present, use the matching
  P0 and P2 colors respectively. Prefer the canonical names for new work.
- For other shared labels, match the existing `tokensave-cli` label of the
  same name. Preserve repository-specific labels, existing issue status and
  unrelated metadata. Never delete or rename labels solely to change a color.
- If the integration cannot edit label definitions, report the discrepancy
  and request an authorized GitHub CLI/API or UI action rather than marking it
  as fixed.
