module.exports = {
    name: 'channelUpdate',
    async run(client, oldChannel, newChannel) {
        try {
            const guild = oldChannel.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntries = auditLogs.entries.filter(log => [11, 13, 14, 15].includes(log.action) && log.targetId === oldChannel.id);
            const auditLogEntry = auditLogEntries.first();
            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return;

            const permissionsChanged = (oldChannel, newChannel) => {
                const oldPerms = oldChannel.permissionOverwrites.cache;
                const newPerms = newChannel.permissionOverwrites.cache;

                if (oldPerms.size !== newPerms.size) return true;

                for (const [id, oldOverwrite] of oldPerms) {
                    const newOverwrite = newPerms.get(id);
                    if (!newOverwrite) return true;

                    if (
                        oldOverwrite.allow.bitfield !== newOverwrite.allow.bitfield ||
                        oldOverwrite.deny.bitfield !== newOverwrite.deny.bitfield
                    ) {
                        return true;
                    }
                }
                return false;
            };

            if (permissionsChanged(oldChannel, newChannel)) return;

            const module = 'antichannelupdate';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const updateBackup = async () => {

                try {
                    newChannel.edit({
                        name: oldChannel.name,
                        type: oldChannel.type,
                        parent: oldChannel.parentId,
                        position: oldChannel.rawPosition,
                        rateLimitPerUser: oldChannel.rateLimitPerUser,
                        nsfw: oldChannel.nsfw,
                        bitrate: oldChannel.bitrate,
                        userLimit: oldChannel.userLimit,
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
                    new: newChannel,
                    old: oldChannel,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await client.module.register.channel(client, guild);
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await updateBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
            await client.module.register.channel(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
