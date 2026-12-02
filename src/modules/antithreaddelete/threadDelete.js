module.exports = {
    name: 'threadDelete',
    async run(client, thread) {
        try {
            const guild = thread.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntries = auditLogs.entries.filter(log => log.action === 112 && log.targetId === thread.id);
            const auditLogEntry = auditLogEntries.first();

            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return;

            const module = 'antithreaddelete';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const createBackup = async () => {

                try {
                    const newThread = await guild.channels.create(thread.name, {
                        type: thread.type,
                        parent: thread.parentId,
                        rateLimitPerUser: thread.rateLimitPerUser,
                        nsfw: thread.nsfw,
                        reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                    });

                    const permissionOverwrites = thread.permissionOverwrites.cache.map(overwrite => {
                        return {
                            id: overwrite.id,
                            allow: overwrite.allow.toArray(),
                            deny: overwrite.deny.toArray(),
                            reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                        };
                    });

                    await newThread.permissionOverwrites.set(permissionOverwrites);
                    return "CREATE";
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
            const action = await createBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
