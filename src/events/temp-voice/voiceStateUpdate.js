module.exports = {
    name: 'voiceStateUpdate',
    async run(client, oldState, newState) {
        try {
            let data = await client.schema.guild.get(client, newState.guild);
            let entry = data?.temp.find(entry => entry.channel === newState.channelId);
            let index = data?.temp.find(index => index?.record?.find(record => record?.channel === oldState?.channelId));
            const parent = newState.guild?.guild?.channels?.cache.get(entry?.parent) || newState?.member?.voice?.channel?.parentId;
            const fetchedChannel = await newState.guild?.channels?.cache.get(newState?.member?.voice?.channel?.id);

            if (entry && parent) {
                if (!entry.state) return;

                const name = await client.build.variable(client, entry.name, newState.member);
                const permissions = fetchedChannel.permissionOverwrites?.cache.map(perm => ({
                    ...perm.toJSON(),
                    permission: perm.toJSON().permission,
                })) || [];

                await newState.guild.channels.create({
                    name: name, type: 2, parent: parent, nsfw: newState.member.voice.channel.nsfw,
                    permissionOverwrites: permissions,
                    bitrate: newState.member.voice.channel.bitrate,
                    rateLimitPerUser: newState.member.voice.channel.rateLimitPerUser,
                    userLimit: entry.limit || newState.member.voice.channel.userLimit,
                    reason: client.schema.path().command.administrator.tempvoc.reason[data.lang.current]
                }).then(async (channel) => {
                    entry.record.push({ channel: channel.id, author: newState.member.user.id, createdAt: Date.now() });
                    await client.schema.guild.update(client, newState.guild, data);

                    await channel.permissionOverwrites.create(newState.guild.roles.everyone, {
                        ViewChannel: entry.invisible ? false : undefined
                    }, client.schema.path().command.administrator.tempvoc.reason[data.lang.current]);

                    await channel.permissionOverwrites.create(newState.member.id, {
                        MoveMembers: entry.move ? true : undefined,
                        ManageChannels: entry.manage ? true : undefined,
                    }, client.schema.path().command.administrator.tempvoc.reason[data.lang.current]);

                    await newState.member.voice.setChannel(channel, client.schema.path().command.administrator.tempvoc.reason[data.lang.current]);

                    const panel = entry.style.includes('panel');
                    if (panel) {
                        return channel.send({
                            content: `<@${oldState.member.user.id}>`,
                            components: await client.build.tempvoc.temporary.component(client, data.lang),
                            files: [client.path.resolve(__dirname, '../../../assets/images/embed-banner.png')],
                            embeds: [await client.build.tempvoc.temporary.embed(client, data.lang, channel.id, newState.guild, data.color)],
                        });
                    };
                });
            };

            setInterval(async () => {
                if (oldState.channelId !== null && oldState.channel && index !== undefined && index !== null && index) {
                    if (oldState.channel.members.filter(x => !x.user.bot).size == 0) {
                        let channel = oldState.guild.channels.cache.get(oldState.channelId);
                        try {
                            await channel.delete();
                        } catch {};
                        index.record.splice(index, 1);
                        await client.schema.guild.update(client, oldState.guild, data);
                    }
                }
            }, 250);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
