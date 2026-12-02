module.exports = {
    name: 'variable',
    description: "Display the list of available template variables",
    usage: 'variable',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'administrator',
    perm: ['ownerlist'],
    context: false,
    dev: false,
    aliases: ['variables'],
    dm: true,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const replacements = await client.build.variable(client, null, message, message, true);

        function formatReplacement(replacement) {
            const value = String(replacement);
            if (value.startsWith('<@') && value.endsWith('>')) {
                return value;
            }
            return `\`${value}\``;
        }

        const variableList = Object.entries(replacements).map(([variableName, replacementFn]) => {
            return replacementFn().then(replacementValue => {
                return variableName !== "lineHeight" ? `・**\`{${variableName}}\`** **=>** **${formatReplacement(replacementValue)}**\n-# **┖ ${client.schema.path().command?.administrator?.variable?.var?.[variableName]?.[lang.current]}**\n\n` : "";
            });
        });

        const embed = {
            title: `・${client.schema.path().command?.administrator?.variable?.embeds?.title?.[lang.current]}`,
            description: `**${client.schema.path().command?.administrator?.variable?.embeds?.description?.[lang.current]}**\n\n${(await Promise.all(variableList)).join('')}`,
            color: color,
        };

        await message.reply({ embeds: [embed] });
        const action = { author: message.user.id, command: this.name, createdAt: Date.now() };
        await client.command.update.action(client, message.guild, action);
    },
};
