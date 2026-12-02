# Changelog

What changed in each release of Noodle. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/): until 1.0, a minor version (0.x) may change things you rely on, and those changes are listed under **Changed**.

Each release is published as a Docker image, `ghcr.io/jonasster/noodle:<version>`.

## [Unreleased]

## [0.1.0] - 2026-12-02

The first public release.

### Added

- A builder for Moodle pages: 17 block types, nine themes, a live preview, a split view and the raw HTML.
- Page templates, snippets, presets, colour palettes and variables.
- Publish checks for missing alt text, placeholder links, empty blocks, skipped heading levels and unresolved variables.
- Import of HTML, `.noodle` project files and Moodle course packages (`.imscc` and `.mbz`).
- Export as Moodle paste HTML or editable Noodle HTML, as a fragment or a full document, and as a `.noodle` project file.
- A Docker image with per-install settings: `SOURCE_URL`, `HUB_URL` and `NOINDEX`.
- The builder opens straight away: there is no landing page, and older links such as `/builder` open the builder too.
- The builder follows the Toodls look: cream paper, ink outlines and Noodle's gold, with Inter Tight, Geist and Geist Mono served from the app itself. Generated pages are unchanged.

[Unreleased]: https://github.com/jonasster/noodle/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/jonasster/noodle/releases/tag/v0.1.0
