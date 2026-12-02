module.exports = {
    name: 'guildMemberUpdate',
    async run(client, oldMember, newMember) {
        try {
            const guild = oldMember.guild;
            if (!guild) return;

            const roles = newMember.roles.cache.filter(role => !oldMember.roles.cache.has(role.id));
            if (roles.size === 0) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntry = auditLogs.entries.find(log => log.target?.id === newMember.id && log.action === 25);
            if (!auditLogEntry) return;

            if (client.user.id === auditLogEntry.executor.id) return;

            const module = 'blacklistrank';
            const data = await client.schema.guild.get(client, guild);

            if (data.blacklistrank === undefined) return;

            const allowed = await client.command.list.entry(client, oldMember, newMember, module);

            if (!allowed) return;

            await new Promise(resolve => setTimeout(resolve, 5000));

            const stillHasRoles = roles.filter(role => newMember.roles.cache.has(role.id));
            if (stillHasRoles.size === 0) return;

            for (const role of stillHasRoles.values()) {
                try {
                    await newMember.roles.remove(role, client.schema.path().command.list.reason[data.lang.current]);
                } catch(error) {
                    await client.error.event(client, { name: this.name }, error);
                };
            }
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
