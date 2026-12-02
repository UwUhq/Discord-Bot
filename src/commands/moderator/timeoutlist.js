const emojiService = require('../../services/EmojiService');
module.exports = {
    name: 'timeoutlist',
    description: "List all currently timed-out members on the server",
    usage: 'timeoutlist',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ModerateMembers', 'UseExternalEmojis'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const guildMembers = await message.guild.members.fetch();
        const str_filtrer = guildMembers.filter(member => member.communicationDisabledUntilTimestamp && member.communicationDisabledUntilTimestamp > Date.now());

        if (str_filtrer.size === 0) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current]}**`);

        let page = 1;
        let itemsPerPage = 15;

        const fetchTimeouts = async () => {
            const totalEntries = str_filtrer.size;
            const totalPages = Math.ceil(totalEntries / itemsPerPage) > 0 ? Math.ceil(totalEntries / itemsPerPage) : '1';
            const usersInList = Array.from(str_filtrer.values()).slice((page - 1) * itemsPerPage, page * itemsPerPage);
            return { totalEntries, totalPages, usersInList };
        };

        const editMessage = async () => {
            const { totalEntries, totalPages, usersInList } = await fetchTimeouts();
            const embed = {
                title: `${client.schema.path().command[this.category][this.name].embed.title[lang.current]} (${totalEntries})`,
                description: `\`\`\`md\n${usersInList.map(member => `- ${member.user.username} (${client.schema.path().id[lang.current]}: ${member.user.id})`).join("\n")}\`\`\``,
                color: color,
            };
            const component = { type: 1, components: [
                { type: 2, emoji: emojiService.toComponent('page_first'), style: 2, custom_id: "min", disabled: page <= 1 },
                { type: 2, emoji: emojiService.toComponent('page_prev'), style: 2, custom_id: "prev", disabled: page <= 1 },
                { type: 2, label: `${page}/${totalPages}`, style: 2, custom_id: "page", disabled: true },
                { type: 2, emoji: emojiService.toComponent('page_next'), style: 2, custom_id: "next", disabled: page >= totalPages },
                { type: 2, emoji: emojiService.toComponent('page_last'), style: 2, custom_id: "max", disabled: page >= totalPages }
            ]};

            return { embeds: [embed], components: [component] };
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now() };
        const msg = await message.reply(await editMessage());
        await client.command.update.action(client, message.guild, action);
        const collector = msg.createMessageComponentCollector({ filter: interaction => interaction.message.id === msg.id });
        let timeoutDuration = 60000;
        let timeout;
        function startTimeout() { timeout = setTimeout(async () => { const disabledComponents = await client.component.disable(msg); try { await msg.edit({ components: disabledComponents }); } catch {} }, timeoutDuration); }
        startTimeout();

        collector.on('collect', async (i) => {
            if (i.user.id !== message.user.id) {
                await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color }], ephemeral: true });
                return i.deferUpdate();
            }
            await i.message.edit({ components: [await client.component.load()] });

            const { totalEntries, totalPages, usersInList } = await fetchTimeouts();

            const actions = {
                min: async () => { page = 1; await i.message.edit(await editMessage()); },
                next: async () => { page++; await i.message.edit(await editMessage()); },
                prev: async () => { page--; await i.message.edit(await editMessage()); },
                max: async () => { page = totalPages; await i.message.edit(await editMessage()); },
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
