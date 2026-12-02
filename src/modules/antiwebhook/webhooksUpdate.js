module.exports = {
    name: 'webhooksUpdate',
    async run(client, webhook) {
        try {
            const guild = webhook.guild;
            if (!guild) return;

            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntry = auditLogs.entries.find(log => [50, 51, 52].includes(log.action));
            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return

            const module = 'antiwebhookupdate';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const commonData = {
                    destined: react === "DELETE" ? "WEBHOOK" : data.antiraid[module].destined,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    channel: webhook,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            const manageBackup = async () => {
                try {
                    const actions = {
                        "CLONE": async () => {
                            const channel = await client.channels.fetch(auditLogEntry.target.channelId);
                            if (channel) {
                                await channel.clone({
                                    name: channel.name,
                                    permissions: channel.permissionOverwrites,
                                    type: channel.type,
                                    topic: channel.topic,
                                    nsfw: channel.nsfw,
                                    bitrate: channel.bitrate,
                                    userLimit: channel.userLimit,
                                    rateLimitPerUser: channel.rateLimitPerUser,
                                    position: channel.position,
                                    reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                                });

                                await channel.delete();
                            }
                        },
                        "DELETE": async () => {
                            await auditLogEntry.target.delete({ reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq` });
                        },
                    };

                    if (actions[data.antiraid[module]?.react]) {
                        await actions[data.antiraid[module]?.react]();
                    }
                    return data.antiraid[module]?.react;
                } catch (error) {
                    await client.error.event(client, { name: this.name }, error)
                    return "NONE";
                }
            };

            if (allowed || !data.antiraid[module]?.state) {
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await manageBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
