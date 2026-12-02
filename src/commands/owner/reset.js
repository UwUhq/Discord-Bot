module.exports = {
    name: 'reset',
    description: "Reset bot settings for this server (irreversible)",
    usage: 'reset',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageRoles'],
    category: 'owner',
    perm: [],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        try {
            let guildData = await client.schema.guild.get(client, message.guild);

            if (Date.now() - guildData?.createdAt < 60 * 60 * 1000) {
                return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name]?.now?.[lang.current]} <t:${Math.floor((guildData.createdAt + 60 * 60 * 1000) / 1000)}:R>.**`);
            };

            await client.schema.guild.reset(client, message.guild);

            await client.module.raid.default(client, message.guild);
            await client.module.register.role(client, message.guild);
            await client.module.register.channel(client, message.guild);
            await client.module.register.invite(client, message.guild);
            await client.module.register.permission(client, message.guild);

            await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].server[lang.current]}**`);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
            await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    },
};
