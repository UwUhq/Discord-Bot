<div align="center">
  <img src="assets/images/bot-avatar.png" alt="UwUhq Avatar" width="128" />
  <h1>UwUhq Public</h1>
  <p>
    <strong>A verified, open-source Discord bot dedicated to Ultra High Quality server management, anti-raid security, moderation, and temporary voice channels.</strong>
  </p>

  <p>
    <a href="https://discord.com/discovery/applications/1188644427724509334">
      <img src="https://img.shields.io/badge/Discord%20Discovery-UwUhq-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord Discovery" />
    </a>
    <a href="https://github.com/UwUhq/public/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/UwUhq/public/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
    </a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 18+" />
    <img src="https://img.shields.io/badge/discord.js-v14-5865F2?style=for-the-badge" alt="discord.js v14" />
  </p>
</div>

---

## About the Project

Originally listed on [Discord App Discovery](https://discord.com/discovery/applications/1188644427724509334) as a verified community bot (**UwUhq**), this project was built to provide **Ultra High Quality** server protection, moderation, and community utilities.

After pausing and shutting down the hosted bot and active operations, we decided to **open-source the entire public codebase** for the community. Everyone is free to host it, learn from it, fork it, customize it, and use it however they see fit under the [MIT License](LICENSE).

---

## Key Features

- **Anti-Raid & Security Modules (`25+` real-time listeners)** — Anti-ban, anti-kick, anti-bot, anti-channel/role create/update/delete, anti-thread, anti-webhook, anti-timeout, anti-mute/deafen/move/disconnect, anti-link, anti-spam, blacklist & rank-blacklist with automated sanctions (`KICK`, `BAN`, `TIMEOUT`, `DERANK`, `WARN`).
- **59 Slash & Prefix Commands** — Organized into `utility`, `moderator`, `administrator`, and `owner` categories with per-command permissions and bypass lists.
- **Temporary Voice Channels** — Auto-created voice channels with interactive user/channel control panels (`rename`, `limit`, `lock/private`, `public`, `claim`, `transfer`, `disconnect`, `block/unblock`).
- **Server Backups & Custom Media** — Save/restore roles, channels, emojis, and settings, plus a canvas welcome-image generator and custom embed builder.
- **10 Built-in Languages** — Instant localization (`EN`, `FR`, `ES`, `DE`, `IT`, `PT`, `RU`, `JA`, `ZH`, `AR`) cached in memory via `LocaleService`.
- **Self-Contained Custom Emoji Pack** — Includes all **67 custom emoji assets** (`assets/emojis/`) with automatic Unicode fallbacks and a one-command `/setupemojis` uploader.

---

## Step-by-Step Installation Guide

### 1. Prerequisites

- **Node.js** `>= 18.x` ([Download Node.js](https://nodejs.org/)) — *or Docker*
- **Git** ([Download Git](https://git-scm.com/))
- A Discord Bot Application created in the [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Configure Your Discord Bot Application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and create (or select) an application.
2. Go to the **Bot** tab and copy your **Bot Token** *(keep it secret!)*.
3. Under **Privileged Gateway Intents**, enable all three intents:
   - **Presence Intent**
   - **Server Members Intent**
   - **Message Content Intent**
4. Under **OAuth2 → URL Generator**, select scopes `bot` and `applications.commands`, grant `Administrator` (or required moderation permissions), and invite the bot to your server.

### 3. Clone & Install Dependencies

```bash
git clone https://github.com/UwUhq/public.git
cd public
npm install
```

### 4. Configure Environment Variables

Copy the example environment file and add your bot token:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Required: Your Discord bot token
DISCORD_TOKEN=your_discord_bot_token_here

# Optional: Discord webhook URL to receive runtime error logs
ERROR_WEBHOOK_URL=
```

*(Optional)* Customize default prefix, embed color, or developer IDs in [config/config.json](config/config.json).

### 5. Start the Bot

**Standard Node.js:**
```bash
npm start
```

**Or using Docker:**
```bash
docker compose up -d --build
```

### 6. Load Custom Bot Emojis (Optional but Recommended)

Out of the box, the bot automatically uses native Unicode emoji fallbacks (`◀️`, `▶️`, `✅`, `🗑️`, etc.) so every menu works immediately with zero setup.

To upload and use the included **67 custom PNG/GIF emojis** from `assets/emojis/`:

- **Upload to your server** (requires a boosted server with 66+ static slots + 1 animated slot):
  ```text
  /setupemojis target:server
  ```
- **Or upload directly as Discord Application Emojis** (recommended — **2,000 free slots**, works across all servers without boosts):
  ```text
  /setupemojis target:application
  ```

All uploaded emoji IDs are automatically saved into [config/emojis.json](config/emojis.json) and the local database (`data/database.json`) and reused across every command without needing a restart.

### 7. Verify Tests

```bash
npm test
```

---

## Project Architecture

```text
UwUhq-Public/
├── index.js                      # Application entry point
├── package.json                  # Dependencies and npm scripts
├── Dockerfile & docker-compose.yml
├── .github/workflows/ci.yml      # Automated GitHub Actions CI
├── .env.example                  # Environment variable template
├── assets/
│   ├── emojis/                   # 67 custom emoji PNG/GIF assets + manifest.json
│   └── images/                   # Bot avatar, backgrounds & status bars
├── config/
│   ├── config.json               # Default bot configuration
│   ├── changelog.json            # Version history & release notes
│   └── emojis.json               # Custom emoji ID mapping (auto-updated by /setupemojis)
├── locales/
│   ├── en.json ... ar.json       # Modular per-language JSON bundles (10 languages)
│   └── meta.json                 # Non-translatable locale metadata (hex colors)
├── tests/
│   └── bot.test.js               # Native Node.js unit & integrity tests
└── src/
    ├── api/                      # External API clients (FiveMClient, RobloxClient)
    ├── builders/                 # Modular UI, panel, backup, and media builders
    ├── commands/                 # 59 slash & prefix commands (administrator, moderator, owner, utility)
    ├── core/                     # BotClient, CommandRegistry, EventRegistry, SlashCommandSync
    ├── events/                   # Discord event handlers
    ├── modules/                  # Anti-raid, anti-spam, anti-link, and blacklist listeners
    ├── services/                 # OOP domain services (Database, Locale, Emoji, Version, Error, Command, Schema, Component, Interval, AntiRaid)
    └── temp-voice/               # Interactive temporary voice channel sub-commands
```

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

Released for free public use under the [MIT License](LICENSE).
