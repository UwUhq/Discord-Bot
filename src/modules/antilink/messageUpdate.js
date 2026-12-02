const linkPattern = /https?:\/\/[^\s]+/g;
const imagePattern = /https?:\/\/.*\.(jpeg|jpg|gif|png|webp|bmp|svg)$/i;
const invitePattern = /(https:\/\/)?(www\.)?(discord\.gg|discord\.me|discordapp\.com\/invite|discord\.com\/invite)\/([a-z0-9-.]+)?/i;
const discordImagePattern = /https?:\/\/cdn\.discordapp\.com\/attachments\/[0-9]+\/[0-9]+\/[a-zA-Z0-9]+\.(jpeg|jpg|gif|png|webp|bmp|svg)/g;

module.exports = {
    name: 'messageUpdate',
    async run(client, oldMessage, newMessage) {
        try {
            const guild = newMessage.guild;
            if (!guild) return;

            if (client.user.id === newMessage.author.id) return;
            if (!imagePattern.test(newMessage.content) && !invitePattern.test(newMessage.content) && !discordImagePattern.test(newMessage.content) && !linkPattern.test(newMessage.content)) return;

            const module = 'antilink';
            const data = await client.schema.guild.get(client, guild);
            const member = await client.users.fetch(newMessage.author.id);

            const allowed = await client.module.allowed(client, guild, member, module);
            const detect = await client.module.message.link(client, newMessage);

            const rec = async (allowed, sanction, react = "NONE") => {
                const commonData = {
                    destined: data.antiraid[module].destined,
                    channel: newMessage.channel.id,
                    module: module,
                    createdAt: Date.now(),
                    react: react,
                    allowed: allowed,
                    sanction: sanction,
                    author: member.id,
                };

                await client.command.update.action(client, guild, commonData);
                await client.module.log(client, guild, commonData);
            };

            if (data.antiraid[module]?.ignored.includes(newMessage.channel.id) || !detect || allowed || !data.antiraid[module]?.state) {
                await rec(data.antiraid[module]?.ignored.includes(newMessage.channel.id) || detect ? true : allowed, "NONE", "NONE");
                return;
            };

            newMessage.channel.send(`\`❕\` <@${newMessage.author.id}>, **${client.schema.path().command.administrator.action.alert.link[data.lang.current]}**`)
                .then(msg => setTimeout(() => msg.delete(), 2000));

            const deleting = async (newMessage) => {
                if (data.antiraid[module].react !== "NONE") {
                    try {
                        await newMessage.delete({ reason: `${client.schema.path().command.administrator.panel.module[module][data.lang.current]} | UwUhq` });
                        return "DELETE";
                    } catch(error) {
                        await client.error.event(client, { name: this.name }, error);
                    }
                }
                return "NONE";
            };

            const sanction = await client.module.sanction(client, member, module, guild);
            const action = await deleting(newMessage);
            await rec(allowed, sanction, action);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
