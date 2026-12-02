# Contributing to UwUhq Public

Thank you for your interest in contributing to **UwUhq Public**!

## Getting Started

1. Fork the repository and clone your fork locally.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your test bot token.
4. Create a feature branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```

## Code Style & Guidelines

- Keep all filenames, identifiers, logs, and documentation in **English**.
- Follow the modular OOP architecture under `src/` (`core/`, `services/`, `builders/`, `api/`, `commands/`, `events/`, `modules/`, `temp-voice/`).
- Run syntax and unit tests before opening a pull request:
  ```bash
  npm test
  ```
- Never commit `.env` files, bot tokens, webhook URLs, or local `data/` / `logs/` files.

## Pull Requests

1. Ensure all changed files pass syntax and lint checks.
2. Write clear, concise commit messages describing **what** changed and **why**.
3. Open a pull request against `main` with a summary of your changes.
