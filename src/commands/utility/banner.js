module.exports = {
    name: 'banner',
    description: "Display the banner of a selected user",
    usage: 'banner [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['public', 'ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        let server = false;

        const user = await client.command.get.user(client, message, args[0], 'user') || message.user;
        const member = await message?.guild?.members?.fetch(user.id).catch(() => null);

        const userData = await client.axios.get(`https://discord.com/api/v10/users/${user.id}`, {
            headers: {
                Authorization: `Bot ${client.config.token}`
            }
        }).then(response => response.data).catch(() => null);

        let serverBannerURL = null;
        let globalBannerURL = null;

        if (member) {
            const bannerData = await client.axios.get(`https://discord.com/api/v10/guilds/${message.guild.id}/members/${member.id}`, {
                headers: {
                    Authorization: `Bot ${client.config.token}`
                }
            }).then(response => response.data).catch(() => null);

            if (bannerData && bannerData.banner) {
                const url = bannerData.banner.startsWith("a_") ? ".gif?size=2048" : ".png?size=2048";
                serverBannerURL = `https://cdn.discordapp.com/guilds/${message.guild.id}/users/${member.id}/banners/${bannerData.banner}${url}`;
            }
        }

        if (userData && userData.banner) {
            const url = userData.banner.startsWith("a_") ? ".gif?size=2048" : ".png?size=2048";
            globalBannerURL = `https://cdn.discordapp.com/banners/${user.id}/${userData.banner}${url}`;
        }

        if (!serverBannerURL && !globalBannerURL) {
            return await client.command.set.message(
                client,
                message,
                `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current]}**`
            );
        }

        if (!globalBannerURL) {
            server = true;
        }

        const isButtonDisabled = !serverBannerURL || !globalBannerURL;

        const editMessage = async () => {
            const embed = {
                title: `・${user.tag}`,
                image: { url: server ? serverBannerURL : globalBannerURL },
                color: color,
            };
            const component = { type: 1, components: [
                { type: 2, label: server ? client.schema.path().command[this.category][this.name].global[lang.current] : client.schema.path().command[this.category][this.name].server[lang.current], style: 2, custom_id: "banner", disabled: isButtonDisabled },
            ]};
            return { embeds: [embed], components: [component] };
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now() };
        const msg = await message.reply(await editMessage());
        await client.command.update.action(client, message.guild, action);
        const collector = msg.createMessageComponentCollector({ filter: interaction => interaction.message.id === msg.id });
        let timeoutDuration = 60000;
        let timeout;

        function startTimeout() {
            timeout = setTimeout(async () => {
                const disabledComponents = await client.component.disable(msg);
                try {
                    await msg.edit({ components: disabledComponents });
                } catch {}
            }, timeoutDuration);
        }
        startTimeout();

        collector.on('collect', async (i) => {
            if (i.user.id !== message.user.id) {
                await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color }], ephemeral: true });
                return i.deferUpdate();
            }
            await i.message.edit({ components: [await client.component.load()] });

            const actions = {
                banner: async () => { server = !server; await i.message.edit(await editMessage()); },
            };

            if (actions[i.customId]) {
                await actions[i.customId]();
                clearTimeout(timeout);
                timeoutDuration += 30000;
                startTimeout();
                try {
                    await i.deferUpdate();
                } catch {}
            }
        });
    },
};
