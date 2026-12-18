# Contributing to OpenCarMods

Use [Discussions](https://github.com/elreco/opencarmods/discussions) for design proposals. Small fixes can go straight to a pull request.

1. Fork the repository, create a branch from main and install Node.js 22.16+.
2. Run `npm ci` and `npm run dev`. Use the demo vehicle for reproducible UI changes.
3. Keep the English and French interfaces equivalent. Choose icons that describe the action and avoid sparkle icons throughout the app. Verify keyboard interaction, reduced motion and a 390 px viewport. Add provider contracts with synthetic fixtures only.
4. Run `npm run build`, `npm test`, `npx playwright install chromium firefox webkit` and `npm run e2e`.
5. Describe visible changes, tests and limitations. Use only assets you have permission to publish. Never submit API keys, user images or unredacted project files.

Read [the architecture](docs/architecture.md) before changing providers or project format. Discuss format migrations before shipping them. Contributions are licensed under Apache 2.0. Be respectful, explain tradeoffs and keep criticism focused on the work.

To share a configuration, follow the [community style guide](apps/web/src/community/README.md). Check that its embedded thumbnail is safe to publish.

## Release checklist

Update the root and desktop versions and lockfiles together. Add a dated section at the top of [CHANGELOG.md](CHANGELOG.md). After merging, dispatch **Prepare Windows release** from main with `gh workflow run release.yml --ref main`. This builds and smoke-tests Windows x64, then creates a draft with a ZIP and SHA-256 checksum. Verify the commit, web CI, deployment, archive and notes before publishing the draft. The archive is unsigned. Never upload local profiles, credentials or render directories.
