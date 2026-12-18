# Working in Orkit

- **Installation requests** — Follow [INSTALL.md](INSTALL.md#agent-instructions). Read the [catalog](orca-catalog.json) to discover plugins. If the user wants to browse, show choices before making changes. Development folders are for editing.
- **Plugin changes** — Each folder under `plugins/` is a separate package. Keep existing IDs stable. For Tide, check both app and terminal palettes. For Marks, check the SVGs and [icon mappings](plugins/marks/icons/theme.json).
- **Validation** — Follow [Preview and test](CONTRIBUTING.md#preview-and-test). Run the [appearance tests](tests/appearance.test.mjs) from the repository root. Refresh preview data when its inputs change. Report what you ran and any checks you could not complete.
- **Releases** — The [catalog script](scripts/catalog.mjs) reads committed plugin files. Follow the [two-commit release workflow](CONTRIBUTING.md#update-the-catalog) when preparing a release. Root documentation changes do not require a plugin version bump.
- **Documentation** — Keep English as the default and preserve [all six README variants](CONTRIBUTING.md#update-the-documentation). Keep the two example prompts short and link to the shared installation guide. Answer the user in their language.
