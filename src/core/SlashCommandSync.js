const { ApplicationCommand } = require('discord.js');

const isValidCommandName = (name) => /^[a-z0-9_-]{1,32}$/.test(name);

async function syncSlashCommands(client, commands, options = { debug: false, guildId: null }) {
    if (!client.readyAt) {
        await new Promise((resolve) => client.once('ready', resolve));
    }

    const currentCommands = await client.application.commands.fetch(
        options.guildId ? { guildId: options.guildId } : undefined
    );

    const newCommands = commands.filter((cmd) => !currentCommands.some((existing) => existing.name === cmd.name));
    for (const newCommand of newCommands) {
        if (isValidCommandName(newCommand.name)) {
            await client.application.commands.create(newCommand, options.guildId || undefined);
        } else {
            console.error(`[BOT] => Invalid slash command name: ${newCommand.name}`.red);
        }
    }

    const deletedCommands = currentCommands
        .filter((existing) => !commands.some((cmd) => cmd.name === existing.name))
        .toJSON();
    for (const deletedCommand of deletedCommands) {
        await deletedCommand.delete();
    }

    const existingCommands = commands.filter((cmd) => currentCommands.some((existing) => existing.name === cmd.name));
    let updatedCommandCount = 0;

    for (const updatedCommand of existingCommands) {
        const previous = currentCommands.find((existing) => existing.name === updatedCommand.name);
        const descriptionChanged = previous.description !== updatedCommand.description;
        const optionsChanged = !ApplicationCommand.optionsEqual(previous.options ?? [], updatedCommand.options ?? []);

        if (descriptionChanged || optionsChanged) {
            if (isValidCommandName(updatedCommand.name)) {
                await previous.edit(updatedCommand);
                updatedCommandCount++;
            } else {
                console.error(`[BOT] => Invalid slash command name: ${updatedCommand.name}`.red);
            }
        }
    }

    return {
        currentCommandCount: currentCommands.size,
        newCommandCount: newCommands.length,
        deletedCommandCount: deletedCommands.length,
        updatedCommandCount,
    };
}

module.exports = syncSlashCommands;
