const fs = require('fs');
const path = require('path');
const axios = require('axios');
const appRoot = require('app-root-path');
const math = require('mathjs');
const arts = require('discord-arts');
const { Agent } = require('undici');
const {
    AttachmentBuilder,
    ActivityType,
    Client,
    Collection,
    GatewayIntentBits,
    Partials,
    PermissionsBitField,
} = require('discord.js');

const FiveMClient = require('../api/FiveMClient');
const VersionService = require('../services/VersionService');
const ErrorService = require('../services/ErrorService');
const CommandService = require('../services/CommandService');
const EmojiService = require('../services/EmojiService');
const LocaleService = require('../services/LocaleService');
const { SchemaService } = require('../services/SchemaService');
const ComponentService = require('../services/ComponentService');
const IntervalService = require('../services/IntervalService');
const AntiRaidService = require('../services/AntiRaidService');
const BuildService = require('../builders/BuildService');

class BotClient extends Client {

    constructor(db) {
        super({
            fetchAllMembers: true,
            restTimeOffset: 0,
            allowedMentions: { parse: ['roles', 'users', 'everyone'], repliedUser: false },
            partials: Object.values(Partials),
            intents: Object.values(GatewayIntentBits),
            presence: {
                status: 'idle',
                activities: [{ name: 'logs...', type: ActivityType.Listening }],
            },
            http: {
                agent: new Agent({ connectTimeout: 30000, bodyTimeout: 30000 }),
            },
        });

        this.db = db;
        this.config = require(path.resolve(appRoot.path, 'config/config.json'));
        if (process.env.DISCORD_TOKEN) {
            this.config.token = process.env.DISCORD_TOKEN;
        }

        this.userActivity = new Collection();
        this.channelRaids = new Collection();
        this.cmds = new Collection();

        this.fivem = FiveMClient;
        this.AttachmentBuilder = AttachmentBuilder;
        this.PermissionsBitField = PermissionsBitField;
        this.appRoot = appRoot;
        this.arts = arts;
        this.math = math;
        this.axios = axios;
        this.path = path;
        this.fs = fs;
        this.autoReconnect = true;

        this.commandsType = { CHAT_INPUT: 1, USER: 2, MESSAGE: 3 };
        this.optionsTypes = {
            SUB_COMMAND: 1,
            SUB_COMMAND_GROUP: 2,
            STRING: 3,
            INTEGER: 4,
            BOOLEAN: 5,
            USER: 6,
            CHANNEL: 7,
            ROLE: 8,
            MENTIONABLE: 9,
            NUMBER: 10,
            ATTACHMENT: 11,
        };

        this.locale = new LocaleService();
        this.emoji = EmojiService;
        this.version = new VersionService();
        this.error = new ErrorService();
        this.command = new CommandService();
        this.schema = new SchemaService(this.locale);
        this.component = new ComponentService();
        this.interval = new IntervalService();
        this.module = new AntiRaidService();
        this.build = new BuildService();
    }

    async start() {
        const token = process.env.DISCORD_TOKEN || this.config.token;
        if (!token || token === 'TOKEN') {
            throw new Error('[BOT] Missing Discord token. Set DISCORD_TOKEN in .env or config/config.json.');
        }

        await this.login(token).catch(() => {
            throw new Error('[BOT] Invalid Discord token or missing gateway intents.');
        });
    }
}

module.exports = BotClient;
