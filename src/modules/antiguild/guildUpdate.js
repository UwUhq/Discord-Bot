const time = {
    60: "1m",
    300: "5m",
    900: "15m",
    1800: "30m",
    3600: "1h"
}

module.exports = {
    name: 'guildUpdate',
    async run(client, oldGuild, newGuild) {
        try {
            const guild = newGuild;
            const auditLogs = await guild.fetchAuditLogs({ limit: 10 });
            const auditLogEntries = auditLogs.entries.filter(log => [1, 211].includes(log.action));
            const auditLogEntry = auditLogEntries.first();
            if (!auditLogEntry) return;

            if (auditLogEntry.executor.id === client.user.id) return

            const module = 'antiguildupdate';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(auditLogEntry.executor.id);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const commonData = {
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    changes: auditLogEntry.changes,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            const restoreBackup = async () => {

                try {
                    await newGuild.edit({
                        name: oldGuild.name,
                        icon: oldGuild.icon,
                        banner: oldGuild.banner,
                        description: oldGuild.description,
                        systemChannel: oldGuild.systemChannel,
                        rulesChannel: oldGuild.rulesChannel,
                        publicUpdatesChannel: oldGuild.publicUpdatesChannel,
                        afkTimeout: oldGuild.afkTimeout,
                        verificationLevel: oldGuild.verificationLevel,
                        explicitContentFilter: oldGuild.explicitContentFilter
                    });

                    return "RESTORE";
                } catch (error) {
                    await client.error.event(client, { name: this.name }, error);
                    return "NONE";
                }
            };

            if (allowed || !data.antiraid[module]?.state) {
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await restoreBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
