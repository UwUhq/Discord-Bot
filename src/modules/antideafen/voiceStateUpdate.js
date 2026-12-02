module.exports = {
    name: 'voiceStateUpdate',
    async run(client, oldState, newState) {
        try {
            const guild = newState.guild;
            if (!guild) return;

            if (oldState.serverDeaf === false && newState.serverDeaf === true && newState.channelId) {

                const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
                const auditLogEntry = auditLogs.entries.find(log => log.action === 24);
                if (!auditLogEntry) return;

                const module = 'antideafen';
                const data = await client.schema.guild.get(client, guild);
                const member = await client.users.fetch(auditLogEntry.executor.id);
                const target = await client.users.fetch(newState.id);

                if (auditLogEntry.executor.id === client.user.id) return;
                if (member.id === target.id) return;

                await client.module.record(client, module, guild, member);
                const allowed = await client.module.allowed(client, guild, member, module);

                const recent = data.antiraid[module].record.filter(rec => Date.now() - rec.createdAt < data.antiraid[module]?.time && rec.author === member.id);

                const rec = async (allowed, sanction, permission, count, react = "NONE") => {
                    const commonData = {
                        destined: data.antiraid[module].destined,
                        target: target.id,
                        module: module,
                        createdAt: Date.now(),
                        react: react,
                        count: count,
                        allowed: allowed,
                        sanction: sanction,
                        permission: permission,
                        author: member.id,
                        current: recent.length,
                    };

                    await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                    await client.module.log(client, guild, commonData);
                };

                if (recent.length < data.antiraid[module]?.count) {
                    await rec(true, "NONE", true, data.antiraid[module]?.count);
                    return;
                }

                if (allowed || !data.antiraid[module]?.state) {
                    await rec(allowed, "NONE", true, "∞");
                    return;
                };

                const sanction = await client.module.sanction(client, member, module, guild);
                const action = await client.module.action(client, module, guild, { target: target });
                const permission = await client.module.permission(client, module, guild);
                await rec(allowed, sanction, permission, data.antiraid[module]?.count, action);
            }
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
