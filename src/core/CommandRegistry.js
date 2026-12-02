const path = require('path');
const { Collection } = require('discord.js');
const appRoot = require('app-root-path').path;
const { EventRegistry, collectJsFiles } = require('./EventRegistry');
const syncSlashCommands = require('./SlashCommandSync');
require('colors');

class CommandRegistry {

    constructor(client) {
        this.client = client;
        this.eventRegistry = new EventRegistry(client);
    }

    async initialize() {
        console.clear();

        this.client.globalCommand = new Collection();
        this.client.tempvocCommand = new Collection();
        this.client.slashCommands = new Collection();
        this.client.suspiciousMessages = new Collection();
        this.client.voiceManager = new Collection();
        this.client.snipes = new Map();
        this.client.PermissionsAntiRaid = new Map();
        this.client.PermissionsAntiKick = new Map();

        this.eventRegistry.loadAll([
            path.join(appRoot, 'src/events'),
            path.join(appRoot, 'src/modules'),
        ]);

        const allCommands = [];

        try {

            const commandFiles = collectJsFiles(path.join(appRoot, 'src/commands'));
            for (const file of commandFiles) {
                const command = require(file);
                if (!command.name) continue;

                this.client.globalCommand.set(command.name, command);
                allCommands.push(command);

                if (Array.isArray(command.aliases)) {
                    command.aliases.forEach((alias) => this.client.globalCommand.set(alias, command));
                }
            }

            const tempVoiceFiles = collectJsFiles(path.join(appRoot, 'src/temp-voice'));
            for (const file of tempVoiceFiles) {
                const command = require(file);
                if (!command.name) continue;
                this.client.tempvocCommand.set(command.name, command);
            }

            this.client.once('ready', async () => {
                for (const [, guild] of this.client.guilds.cache) {
                    await guild.members.fetch().catch(() => null);
                }

                try {
                    await syncSlashCommands(this.client, allCommands, { debug: true });
                } catch (error) {
                    if (error.code === 50001) {
                        console.error('[CMD] => Missing access while syncing commands on one or more guilds.'.red);
                    } else {
                        console.error('[CMD] => Failed to synchronize slash commands:'.red, error);
                    }
                }
            });
        } catch (error) {
            console.error('[CMD] => Failed to load commands:'.red, error);
        }
    }
}

module.exports = CommandRegistry;
