module.exports = {
    name: 'guildMemberAdd',
    async run(client, member) {
        try {
            const guild = member.guild;
            if (!guild) return;

            const data = await client.schema.guild.get(client, guild);

            if (data.join === undefined) return;
            if (!data.join.state) return;

            const channel = member.guild.channels.cache.get(data.join.send.channel);
            if (!channel) return;

            const content = async () => {

                if (data.join.message.image !== null && data.join.message.type === "IMAGE") {
                    return await client.build.join.image(client, member);
                };

                if (data.join.message.embed !== null && data.join.message.type === "EMBED") {
                    return await client.build.join.embeds(client, member);
                };

                if (data.join.message.content !== null && data.join.message.type === "CONTENT") {
                    return await client.build.join.content(client, member);
                };
            };

            const sendMessage = async (c, threadId = false) => {

                if (data.join.webhook) {

                    let webhooks = await channel?.fetchWebhooks();
                    let webhook = webhooks?.first()
                        || await channel.createWebhook({
                            name: member.guild.name,
                            avatar: member.guild.iconURL({ format: 'png' }),
                        });

                    let contentMessage = await content()
                    if (threadId) contentMessage.threadId = threadId;

                    const message = await webhook.send(contentMessage);

                    try {
                        if (data?.join?.delete?.state && data?.join?.delete?.state !== undefined && data.join.send.type !== "THREAD") {
                            setTimeout(async () => {
                                message.delete();
                            }, data?.join?.delete?.timeout);
                        }
                    } catch {

                    }
                } else {
                    const message = await c.send(await content());

                    try {
                        if (data?.join?.delete?.state && data?.join?.delete?.state !== undefined && data.join.send.type !== "THREAD") {
                            setTimeout(async () => {
                                message.delete();
                            }, data?.join?.delete?.timeout);
                        }
                    } catch {

                    }
                };
            };

            const roleAdd = async (member) => {
                try {
                    const role = await member.guild.roles.cache.get(data.join.role);
                    if (!role) return;

                    await member.roles.add(role, `${client.schema.path().command.administrator.join.embeds?.title[data.lang.current]} | UwUhq`);
                } catch {
                    return;
                }
            };

            await roleAdd(member);

            if (data.join.send.type === "THREAD") {

                const thread = await channel.threads.create({
                    name: await client.build.variable(client, data.join.send.threadName, member),
                    autoArchiveDuration: 10080,
                    reason: `${client.schema.path().command.administrator.join.embeds?.title[data.lang.current]} | UwUhq`,
                    type: 12,
                    invitable: false,
                });

                try {
                    thread.send(`<@${member.id}>`).then(msg => setTimeout(() => msg.delete(), 1000));
                } catch(err) {
                    await thread.members.add(member.id);
                    console.log(err);
                };

                await thread.sendTyping();
                await new Promise(resolve => setTimeout(resolve, 5000));
                await sendMessage(thread, thread.id);
            };

            if (data.join.send.type === "CHANNEL") {
                await sendMessage(channel);
            };
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    },
};
