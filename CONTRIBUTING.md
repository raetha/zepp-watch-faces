# Contributing

Bug reports and ideas are welcome as issues. For a bug, say which face and version, your watch model, and which complications were showing; a photo of the watch helps.

- **Pull requests:** open them against `dev`, not `main` (`main` only receives releases).
- **Run the checks first:** `npm test`, and `npm run assets` if you changed a design (commit what it generates). [docs/development.md](docs/development.md) has the setup, and how to check a face on the real firmware in the emulator.
- **Add a changelog line** under `## [Unreleased]` in the face's `CHANGELOG.md`, written for the people who install it. Don't change versions or date a section: that's the release step.
- **Sextant's and Twisted Sextant's designs are settled.** [Tried and dropped](faces/sextant/docs/design.md#tried-and-dropped) lists what was considered, so please open an issue before working on a different look. A new face is welcome to start from them.
- **Licences:** `lib/` and `tools/` are MIT; each face is CC BY-NC-SA 4.0 ([LICENSE](LICENSE)). Artwork has to be your own.
