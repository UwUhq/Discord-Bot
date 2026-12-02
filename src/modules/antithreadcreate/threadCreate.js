module.exports = {
    name: 'threadCreate',
    async run(client, thread) {
        try {
            const guild = thread.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntries = auditLogs.entries.filter(log => log.action === 110 && log.targetId === thread.id);
            const auditLogEntry = auditLogEntries.first();
            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return

            const module = 'antithreadcreate';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const deleteBackup = async () => {

                try {
                    await thread.delete({ reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq` });
                    return "DELETE";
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
                    thread: thread,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await deleteBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
