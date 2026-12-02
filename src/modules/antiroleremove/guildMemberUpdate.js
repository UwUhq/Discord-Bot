module.exports = {
    name: 'guildMemberUpdate',
    async run(client, oldMember, newMember) {
        try {
            const guild = oldMember.guild;
            if (!guild) return;

            const roles = oldMember.roles.cache.filter(role => !newMember.roles.cache.has(role.id));
            if (roles.size === 0) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntry = auditLogs.entries.find(log => log.target?.id === newMember.id && log.action === 25);
            if (!auditLogEntry) return;

            if (client.user.id === auditLogEntry.executor.id) return;

            const module = 'antiroleremove';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            const target = await client.users.fetch(auditLogEntry.target.id);

            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const rec = async (allowed, sanction, permission, react = "NONE", role) => {
                const reason = auditLogEntry.reason || client.schema.path().nonereason[data.lang.current];
                const commonData = {
                    reason: reason,
                    destined: data.antiraid[module].destined,
                    target: target.id,
                    role: role.id,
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
                await roles.forEach(async (role) => await rec(allowed, "NONE", true, "NONE", role));
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const permission = await client.module.permission(client, module, guild);
            await roles.forEach(async (role) => {
                const action = await client.module.action(client, module, guild, { target: target, role: role });
                await rec(allowed, sanction, permission, action, role);
            });
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
