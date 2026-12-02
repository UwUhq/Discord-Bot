module.exports = {
    name: 'guildBanRemove',
    async run(client, ban) {
        try {
            const guild = ban.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntry = auditLogs.entries.find(log => log.target?.id === ban.user.id && log.action === 23);
            if (!auditLogEntry) return;

            if (client.user.id === auditLogEntry.executor.id) return;

            const module = 'antiunban';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            const target = await client.users.fetch(auditLogEntry.target.id);

            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const commonData = {
                    destined: data.antiraid[module].destined,
                    target: target.id,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await rec(allowed, "NONE", true);
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await client.module.action(client, module, guild, { target: target });
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};

