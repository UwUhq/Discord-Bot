module.exports = {
    name: 'serverbanner',
    description: "Display the server banner",
    usage: 'serverbanner',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['public', 'ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        let serverBannerURL = null;

        try {
            const { data: guildData } = await client.axios.get(`https://discord.com/api/v10/guilds/${message.guild.id}`, {
                headers: {
                    Authorization: `Bot ${client.config.token}`
                }
            });

            if (guildData.banner) {
                const format = guildData.banner.startsWith("a_") ? "gif" : "webp";
                serverBannerURL = `https://cdn.discordapp.com/banners/${message.guild.id}/${guildData.banner}.${format}?size=240`;
            }
        } catch (error) {}

        if (!serverBannerURL) {
            return await client.command.set.message(
                client,
                message,
                `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current]}**`
            );
        }

        const embed = {
            title: client.schema.path().command[this.category][this.name].title[lang.current],
            image: { url: serverBannerURL },
            color: color,
        };

        try {
            await message.reply({ embeds: [embed] });
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    },
};
