module.exports = {
    name: 'avatar',
    description: "Display the avatar of a selected user",
    usage: 'avatar [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['public', 'ownerlist', ],
    context: true,
    dev: false,
    aliases: ['pic', 'av', 'pp'],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        let server = false;

        const user = await client.command.get.user(client, message, args[0], 'user') || message.user;
        const member = await message?.guild?.members?.fetch(user.id).catch(() => null);
        const serverAvatarURL = member ? member.displayAvatarURL({ dynamic: true, size: 512 }) : null;
        const globalAvatarURL = user.displayAvatarURL({ dynamic: true, size: 512 });
        const isButtonDisabled = !serverAvatarURL || serverAvatarURL === globalAvatarURL;

        const editMessage = async () => {
            const embed = {
                title: `・${user.tag}`,
                image: { url: server ? serverAvatarURL : globalAvatarURL },
                color: color,
            };
            const component = { type: 1, components: [
                { type: 2, label: server ? client.schema.path().command[this.category][this.name].global[lang.current] : client.schema.path().command[this.category][this.name].server[lang.current], style: 2, custom_id: "avatar", disabled: isButtonDisabled },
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
                avatar: async () => { server = !server; await i.message.edit(await editMessage()); },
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
