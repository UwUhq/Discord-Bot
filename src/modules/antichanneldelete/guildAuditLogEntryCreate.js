module.exports = {
    name: 'guildAuditLogEntryCreate',
    async run(client, entry, guild) {
        try {
            if (entry.action !== 12) return;
            if (entry.executorId === client.user.id) return;
            if (!guild) return;

            const module = 'antichanneldelete';
            const data = await client.schema.guild.get(client, guild);

            if (data.antiraid[module]?.raids) return;

            await client.module.raid.state(client, guild, module);
            const member = await client.users.fetch(entry.executorId);
            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            await guild.channels.fetch();
            const initialChannels = new Set(guild.channels.cache.keys());

            const waitForEnd = async (oldChannelCount) => {
                const waitTime = 5000;
                while (true) {
                    await new Promise((resolve) => setTimeout(resolve, waitTime));
                    const currentChannelCount = guild.channels.cache.size;
                    if (currentChannelCount === oldChannelCount) {
                        break;
                    }
                    oldChannelCount = currentChannelCount;
                }
            };

            const createChannel = async (channel, parentId = null) => {
                try {
                    const createdChannel = await guild.channels.create({
                        ...channel,
                        permissionOverwrites: channel.permissions,
                        parent: parentId,
                        reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`
                    });

                    return createdChannel;
                } catch (error) {
                    await client.error.event(client, { name: this.name }, error);
                    return null;
                }
            };

            await waitForEnd(initialChannels);

            const backup = data.channels;
            const newCategorys = new Map();
            const newChannels = new Map();
            let createdChannelsCount = 0;

            const serverChannels = guild.channels.cache.map(channel => channel.id);
            const deletedChannels = backup.filter(savedChannel => !serverChannels.includes(savedChannel.id));

            const createBackup = async () => {

                const categories = backup.filter(c => c.type === 4).sort((a, b) => a.position - b.position);

                for (const c of categories) {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (!existingChannel && c.type === 4) {
                        const recreatedCategory = await createChannel(c);
                        newCategorys.set(c.id, recreatedCategory.id);
                        createdChannelsCount++;
                    }
                }

                const channels = backup.filter(c => c.type !== 4).sort((a, b) => a.position - b.position);

                for (const c of channels) {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (!existingChannel && c.type !== 4) {
                        const parentID = newCategorys.get(c.parentId) || c.parentId;
                        const recreatedChannel = await createChannel(c, parentID);
                        newChannels.set(c.id, recreatedChannel.id);
                        createdChannelsCount++;
                    }
                }

                for (const c of backup) {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (existingChannel && c.parentID && !existingChannel.parentId) {
                      const parentCategoryID = newCategorys.get(c.parentID) || c.parentID;
                      await existingChannel.setParent(parentCategoryID ? guild.channels.cache.get(parentCategoryID) : null);
                    }
                }

                for (const channel of guild.channels.cache.values()) {
                    if (channel.type !== 4 && !channel.parentId) {
                        const og = backup.find(c => c.id === channel.id);
                        if (og && og.parentId) {
                            const parentId = newCategorys.get(og.parentId);
                            if (parentId) {
                                await channel.setParent(parentId, { reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq`  });
                            }
                        }
                    }
                }

                return "CREATE"
            };

            const rec = async (allowed, sanction, permission, react = "NONE") => {
                const commonData = {
                    destined: data.antiraid[module].destined,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    size: createdChannelsCount,
                    allowed: allowed,
                    sanction: sanction,
                    permission: permission,
                    author: member.id,
                    current: deletedChannels.length,
                };

                await client.command.update.action(client, guild, { ...commonData, reason: client.schema.path().command.administrator.action.details.action[data.lang.current] });
                await client.module.log(client, guild, commonData);
            };

            if (allowed || !data.antiraid[module]?.state) {
                await client.module.register.channel(client, guild);
                await client.module.register.role(client, guild);
                await rec(allowed, "NONE", true, "NONE");
                return;
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await createBackup();
            const permission = await client.module.permission(client, module, guild);
            await rec(allowed, sanction, permission, action);

            await client.module.raid.state(client, guild, module);
            await client.module.register.channel(client, guild);
            await client.module.register.role(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
