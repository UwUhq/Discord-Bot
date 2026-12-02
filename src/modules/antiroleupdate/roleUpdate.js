module.exports = {
    name: 'roleUpdate',
    async run(client, oldRole, newRole) {
        try {
            const guild = oldRole.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntries = auditLogs.entries.filter(log => log.action === 31 && log.targetId === oldRole.id);
            const auditLogEntry = auditLogEntries.first();
            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return;

            const module = 'antiroleupdate';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const updateBackup = async () => {

                try {
                    await newRole.edit({
                        name: oldRole.name,
                        color: oldRole.color,
                        hoist: oldRole.hoist,
                        permissions: oldRole.permissions,
                        mentionable: oldRole.mentionable,
                        position: oldRole.rawPosition,
                        reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                    });
                    return "RESTORE";
                } catch (error) {
                    return "NONE";
                }
            };

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const commonData = {
                    destined: data.antiraid[module].destined,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    new: newRole,
                    old: oldRole,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await client.module.register.role(client, guild);
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await updateBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
            await client.module.register.role(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
