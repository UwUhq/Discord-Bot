module.exports = {
    name: 'guildAuditLogEntryCreate',
    async run(client, entry, guild) {
        try {
            if (!guild || entry.action !== 32 || entry.executorId === client.user.id) return;

            const module = 'antiroledelete';
            const data = await client.schema.guild.get(client, guild);
            if (data.antiraid[module]?.raids) return;

            await client.module.raid.state(client, guild, module);
            const member = await client.users.fetch(entry.executorId);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            await guild.roles.fetch();
            const initialRoles = new Set(guild.roles.cache.keys());

            const waitForEnd = async (oldRoleCount) => {
                const waitTime = 5000;
                while (true) {
                    await new Promise((resolve) => setTimeout(resolve, waitTime));
                    const currentRoleCount = guild.roles.cache.size;
                    if (currentRoleCount === oldRoleCount) {
                        break;
                    }
                    oldRoleCount = currentRoleCount;
                }
            };

            const createRole = async (roleData) => {
                try {
                    return await guild.roles.create({
                        ...roleData,
                        reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                    });
                } catch (error) {
                    return null;
                }
            };

            await waitForEnd(initialRoles);
            const backup = data.roles || [];
            const newRoles = new Map();
            let createdRolesCount = 0;

            const deletedRoles = backup.filter(savedRole => !guild.roles.cache.has(savedRole.id));

            const createBackup = async () => {
                for (const r of backup.sort((a, b) => a.position - b.position)) {
                    const existingRole = guild.roles.cache.get(r.id);
                    if (!existingRole && !r.managed) {
                        const recreatedRole = await createRole(r);
                        if (recreatedRole) {
                            newRoles.set(r.id, recreatedRole.id);
                            createdRolesCount++;
                        }
                    }
                }

                for (const c of data.channels.sort((a, b) => a.position - b.position)) {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (!existingChannel) continue;

                    for (const permissionOverwrite of c.permissions) {
                        const oldRoleId = permissionOverwrite.id;
                        const newRoleId = newRoles.get(oldRoleId) || oldRoleId;
                        const allow = BigInt(permissionOverwrite.allow);
                        const deny = BigInt(permissionOverwrite.deny);

                        const role = guild.roles.cache.get(newRoleId);
                        if (!role) continue;

                        await existingChannel.permissionOverwrites.edit(role, {
                            allow: allow,
                            deny: deny
                        }).catch(console.error);
                    }
                }

                return "CREATE";
            };

            const logAction = async (allowed, sanction, permission, action = "NONE") => {
                const logData = {
                    destined: data.antiraid[module]?.destined,
                    module: module,
                    createdAt: Date.now(),
                    react: action,
                    size: createdRolesCount,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                    current: deletedRoles.length,
                };

                await client.command.update.action(client, guild, { ...logData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, logData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await client.module.register.role(client, guild);
                await client.module.register.channel(client, guild);
                await logAction(allowed, "NONE", true);
                return;
            }

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await createBackup();
            const permission = await client.module.permission(client, module, guild);
            await logAction(allowed, sanction, permission, action);

            await client.module.raid.state(client, guild, module);
            await client.module.register.role(client, guild);
            await client.module.register.channel(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
