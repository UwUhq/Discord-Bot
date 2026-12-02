require('dotenv').config();

const path = require('path');
const DatabaseService = require('./src/services/DatabaseService');
const BotClient = require('./src/core/BotClient');
const CommandRegistry = require('./src/core/CommandRegistry');

const db = new DatabaseService(path.join(__dirname, 'data/database.json'));
const client = new BotClient(db);
const registry = new CommandRegistry(client);

registry.initialize().then(() => client.start());

process.on('unhandledRejection', (err) => {
    console.error('[Process] Unhandled Rejection:', err);
});

process.on('uncaughtExceptionMonitor', (err) => {
    console.error('[Process] Uncaught Exception:', err);
});
