const emojiService = require('../../services/EmojiService');
module.exports = {
    name: 'help',
    description: "Display the list of available bot commands",
    usage: 'help',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    perm: ['public', 'ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: true,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const findCommands = async (commandName) => {
            const cmd = client.globalCommand.get(commandName);
            if (!cmd) return null;
            return cmd;
        };

        const cmd = await findCommands(args[0]);

        if (cmd !== null) {
            const description = client.schema.path()?.command?.[cmd.category]?.[cmd.name]?.description?.[lang.current];
            const permissions = await Promise.all(cmd.permission.map(async (permission) => client.schema.path().permission.list[permission][lang.current]));

            const dm = cmd.mp ? client.schema.path()[this.name].embed.mp[lang.current] : client.schema.path()[this.name].embed.server[lang.current]

            const options = cmd.options.map(option => {
                const optionName = option.name;
                const requiredStatus = option.required ? `**\`[${optionName}]\`**` : `**\`<${optionName}>\`**`;
                return option.name === "reset" ? "**\`[all/server/bot]\`**" : requiredStatus.replace('type', 'all');
            });

            const embed = {
                title: `・${client.schema.path()[this.name].embed.command[lang.current]} /${cmd.name}`,
                description: `**${client.schema.path()[this.name].embed.bio[lang.current]}:** ${description} (${dm})\n**${client.schema.path()[this.name].embed.permissions[lang.current]}:** ${permissions.join(', ')}\n**${client.schema.path()[this.name].embed.aliases[lang.current]}:** ${cmd.aliases.join(', ')}`,
                color: color,
            };

            return message.reply({ embeds: [embed] });
        };

        const allowedCategories = ['utility', 'moderator', 'administrator', 'owner'];
        const commands = await client.application.commands.fetch();
        let currentCategoryIndex = 0;
        let slashCommand = false;

        const fetchCommands = async (category) => {
            const str_filtrer = client.globalCommand.filter(cmd => cmd.category === category);
            const totalEntries = str_filtrer.size;
            const cmdsInList = str_filtrer;
            return { totalEntries, cmdsInList };
        };

        const editMessage = async (category) => {
            const { totalEntries, cmdsInList } = await fetchCommands(category);
            const commandNames = new Set();
            const embed = {
                title: `・${client.schema.path()[this.name].category[category][lang.current]} (${totalEntries})`,
                description: `**${client.schema.path()[this.name].embed.description[lang.current]} \`${prefix}help <command>\`**\n\n${cmdsInList.map(cmd => {
                    if (commandNames.has(cmd.name)) return;
                    commandNames.add(cmd.name);

                    const command = commands.find(command => command.name === cmd.name);
                    const description = client.schema.path()?.command?.[cmd.category]?.[cmd.name]?.description?.[lang.current];

                    const options = command.options.map(option => {
                        const optionName = option.name;
                        const requiredStatus = option.required ? `**\`[${optionName}]\`**` : `**\`<${optionName}>\`**`;
                        return option.name === "reset" ? "**\`[all/server/bot]\`**" : requiredStatus.replace('type', 'all');
                    });

                    return slashCommand ? `・**</${command.name}:${command.id}>** ${options.join(' ')}\n-# **┖ ${description}**\n\n` : `・**\`${prefix}${cmd.name}\`** ${options.join(' ')}\n-# **┖ ${description}**\n\n`;
                }).join('')}`,
                color: color,
            };
            const component = { type: 1, components: [
                { type: 2, emoji: emojiService.toComponent('page_prev'), style: 2, custom_id: "prev" },
                { type: 2, emoji: emojiService.toComponent('slash_command'), style: 2, custom_id: "slash"  },
                { type: 2, emoji: emojiService.toComponent('page_next'), style: 2, custom_id: "next" },
            ]};

            return { embeds: [embed], components: [component] };
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now() };
        const msg = await message.reply(await editMessage(allowedCategories[currentCategoryIndex]));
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
                next: async () => {
                    currentCategoryIndex = (currentCategoryIndex + 1) % allowedCategories.length;
                    await i.message.edit(await editMessage(allowedCategories[currentCategoryIndex]));
                },
                prev: async () => {
                    currentCategoryIndex = (currentCategoryIndex - 1 + allowedCategories.length) % allowedCategories.length;
                    await i.message.edit(await editMessage(allowedCategories[currentCategoryIndex]));
                },
                slash: async () => {
                    slashCommand = !slashCommand;
                    await i.message.edit(await editMessage(allowedCategories[currentCategoryIndex]));
                },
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
