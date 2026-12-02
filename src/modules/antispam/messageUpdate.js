module.exports = {
    name: 'messageUpdate',
    async run(client, oldMessage, newMessage) {
        try {
            const guild = newMessage.guild;
            if (!guild) return;
            if (client.user.id === newMessage.author.id) return;
            if (newMessage.author.bot) return;

            const module = 'antispam';
            let data = await client.schema.guild.get(client, guild);
            const member = await newMessage.guild.members.cache.get(newMessage.author.id);

            await client.module.record(client, module, guild, member);
            const allowed = await client.module.allowed(client, guild, member, module);

            let deletedCount = 0;

            const userActivity = client.userActivity;

            const userId = newMessage.author.id;
            const channelId = newMessage.channel.id;
            const now = Date.now();

            if (!userActivity.has(userId)) {
                userActivity.set(userId, {});
            }

            const userChannels = userActivity.get(userId);

            if (!userChannels[channelId]) {
                userChannels[channelId] = {
                    timestamps: [],
                    isSpamming: false,
                    spamMessages: [],
                    timeoutId: null,
                };
            }

            const userData = userChannels[channelId];
            userData.timestamps.push(now);
            userData.spamMessages.push(newMessage.id);

            userData.timestamps = userData.timestamps.filter(timestamp => now - timestamp <= data.antiraid[module]?.time);

            if (userData.timestamps.length >= data.antiraid[module]?.count && !userData.isSpamming) {
                userData.isSpamming = true;
            }

            if (userData.timeoutId) {
                clearTimeout(userData.timeoutId);
            }

            const rec = async (allowed, sanction, react = "NONE") => {
                const commonData = {
                    destined: data.antiraid[module].destined,
                    channel: newMessage.channel.id,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    size: deletedCount,
                    allowed: allowed,
                    sanction: sanction,
                    author: member.id,
                    current: userData.spamMessages.length,
                };

                await client.command.update.action(client, guild, commonData);
                await client.module.log(client, guild, commonData);
            };

            userData.timeoutId = setTimeout(async () => {
                const lastTimestamp = userData.timestamps[userData.timestamps.length - 1] || 0;

                if (userData.isSpamming && Date.now() - lastTimestamp >= 2000) {
                    if (data.antiraid[module]?.ignored.includes(channelId) || !data.antiraid[module]?.state || allowed) {
                        delete userChannels[channelId];
                        if (Object.keys(userChannels).length === 0) {
                            userActivity.delete(userId);
                        }
                        await rec(allowed, "NONE", "NONE");
                        return;
                    }

                    newMessage.channel.send(`\`❕\` <@${newMessage.author.id}>, **${client.schema.path().command.administrator.action.alert.spam[data.lang.current]}**`)
                        .then(msg => setTimeout(() => msg.delete(), 2000));

                    for (const messageId of userData.spamMessages) {
                        try {
                            const spamMessage = await newMessage.channel.messages.fetch(messageId);
                            if (spamMessage) {
                                await spamMessage.delete();
                                deletedCount++;
                            }
                        } catch (error) {}
                    }

                    const sanction = await client.module.sanction(client, member, module, guild);
                    await rec(allowed, sanction, "DELETE");

                    userData.isSpamming = false;
                    userData.timestamps = [];
                    userData.spamMessages = [];
                    delete userChannels[channelId];
                    if (Object.keys(userChannels).length === 0) {
                        userActivity.delete(userId);
                    }
                }
            }, 2000);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
