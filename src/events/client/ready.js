module.exports = {
    name: 'ready',
    async run(client) {
        await client.emoji.syncFromDatabase(client.db);

        for (const [, guild] of client.guilds.cache) {
            await client.schema.guild.config(client, guild);
            await client.module.register.role(client, guild);
            await client.module.register.channel(client, guild);
            await client.module.register.invite(client, guild);
            await client.module.register.permission(client, guild);
            await client.module.raid.default(client, guild);
        }

        console.log(`[BOT]`.brightMagenta + ` =>`.grey + ` ${client.user.tag} (ID: ${client.user.id})`.brightCyan + ` connected.`.green);

        await client.version.update(client);
    },
};
