module.exports = {
    name: 'servericon',
    description: "Display the server icon",
    usage: 'servericon',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['public', 'ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        const serverIconURL = message.guild.iconURL({ dynamic: true, size: 1024 });
        if (!serverIconURL) {
            return await client.command.set.message(
                client,
                message,
                `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current]}**`
            );
        }

        const embed = {
            title: client.schema.path().command[this.category][this.name].title[lang.current],
            image: { url: serverIconURL },
            color: color,
        };

        try {
            await message.reply({ embeds: [embed] });
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
