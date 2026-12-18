# TokenSave Plugins — testing guidance

Read with [AGENTS.md](AGENTS.md). All rules below remain mandatory within their scope.

## Testing

Every new integration and behavioral change must include appropriate tests.

Test coverage should include:

- Installation.
- Reinstallation.
- Upgrade.
- Uninstallation.
- Missing TokenSave executable.
- Incompatible TokenSave versions.
- Invalid configurations.
- Existing legacy integrations.
- Duplicate hook prevention.
- Duplicate MCP registration prevention.
- Repository initialization.
- Repository exclusions.
- Git worktrees.
- Concurrent sessions.
- Paths containing spaces.
- Permission failures.
- Hook timeouts.
- Cross-platform compatibility.

Use mocks for unit tests where appropriate.

Use real TokenSave installations and supported agent versions for integration tests whenever practical.

Never claim that tests passed unless they were actually executed.

Document any manual verification that remains outstanding.

## Continuous Integration

CI workflows should:

- Validate plugin manifests and configuration schemas.
- Run formatting and linting checks.
- Run unit and integration tests.
- Validate supported TokenSave versions.
- Test Linux, macOS and Windows where applicable.
- Validate installation and uninstallation.
- Detect dependency and security issues.
- Prevent broken releases.

Use path-based filtering where appropriate to avoid running unrelated plugin workflows.

Do not publish releases when required validation fails.

## Definition of Done

A change is complete when:

- [ ] The implementation satisfies the relevant issue.
- [ ] Official agent integration requirements are respected.
- [ ] Existing functionality remains compatible.
- [ ] No unnecessary dependencies have been introduced.
- [ ] Relevant tests have been added.
- [ ] Required tests have passed.
- [ ] Security implications have been evaluated.
- [ ] Cross-platform implications have been evaluated.
- [ ] Installation and uninstallation behavior is correct.
- [ ] Duplicate integrations are prevented.
- [ ] Documentation is up to date.
- [ ] Remaining limitations are explicitly documented.
