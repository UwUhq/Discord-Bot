const emojiService = require('../../services/EmojiService');
module.exports = {
    name: 'changelog',
    description: "View bot version changelogs",
    usage: 'changelog',
    permission: ['Administrator'],
    category: 'owner',
    perm: ['administrator', 'ownerlist'],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        let str_filtrer = await client.version.path();
        const data = await client.schema.guild.get(client, message.guild);

        const generateLogPages = async (logs) => {
            const count = 4;
            const loglist = await Promise.all(logs.map(async (log, index) => {
                const reverseIndex = logs.length - index;
                const formattedDate = `<t:${Math.floor(new Date(log.date).getTime() / 1000)}:d>`;
                const formattedTime = `<t:${Math.floor(new Date(log.date).getTime() / 1000)}:T>`;

                const details = {
                    title: log.title ? `${client.schema.path().command[this.category][this.name].embed.functionality[lang.current]}: ${log.title[lang.current]}\n` : '',
                    description: log.description ? `${client.schema.path().command[this.category][this.name].embed.description[lang.current]}: ${log.description[lang.current]}\n` : '',
                };

                const formattedDetails = Object.values(details).some(Boolean)
                    ? `\`\`\`fix\n${Object.values(details).join('')}\`\`\``
                    : null;

                return `\`⚙️\`**${client.schema.path().command[this.category][this.name].embed.log[lang.current]}${reverseIndex}**\n\`🛠️\` **${client.schema.path().command[this.category][this.name].embed.version[lang.current]}${log.version}**\n\`🕖\` ${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]}**${formattedDate} ${formattedTime}**\n${formattedDetails}`;
            }));
            const pages = [];
            for (let i = 0; i < loglist.length; i += count) {
                pages.push(loglist.slice(i, i + count).join('\n'));
            }
            return pages;
        };

        if (!str_filtrer || str_filtrer.length === 0) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current]}**`);
        }

        str_filtrer.sort((a, b) => new Date(b.date) - new Date(a.date));
        const pages = await generateLogPages(str_filtrer);
        let page = 1;
        const totalPages = pages.length || 1;

        const editMessage = async () => {
            const embed = {
                title: `${client.schema.path().command[this.category][this.name].embed.title[lang.current]} (${str_filtrer.length})`,
                description: pages[page - 1],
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
