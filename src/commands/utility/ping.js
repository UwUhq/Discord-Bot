module.exports = {
    name: 'ping',
    description: "Check Discord API and bot latency",
    usage: 'ping',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        const apiPingStart = Date.now();
        const apiPing = Date.now() - apiPingStart;

        const botPing = client.ws.ping;

        const api = `-# **┖${client.schema.path().command[this.category][this.name].embeds.description.api[lang.current]}**\n\n`;
        const bot = `-# **┖${client.schema.path().command[this.category][this.name].embeds.description.bot[lang.current]}**`;

        const embed = {
            title: "・"+client.schema.path().command[this.category][this.name].embeds.title[lang.current],
            description: `・**\`${client.schema.path().command[this.category][this.name].embeds.api[lang.current]}\` => \`${apiPing}ms\`**\n${api}・**\`${client.schema.path().command[this.category][this.name].embeds.bot[lang.current]}\` => \`${botPing}ms\`**\n${bot}`,
            color: color,
        };

        try {
            await message.reply({ embeds: [embed] });
        } catch(error) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
