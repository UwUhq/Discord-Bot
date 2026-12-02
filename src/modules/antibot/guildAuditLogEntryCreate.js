module.exports = {
    name: 'guildAuditLogEntryCreate',
    async run(client, entry, guild) {
        try {
            if (!guild) return;
            if (entry.action !== 28) return;

            const module = 'antibot';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(entry.executorId);
            const bot = await client.users.fetch(entry.targetId);

            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const log = {
                    bot: bot.id,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    destined: data.antiraid[module].destined,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };
                await client.command.update.action(client, guild, log);
                await client.module.log(client, guild, log);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await rec(allowed, "NONE", true);
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await client.module.action(client, module, guild, { target: bot });
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
