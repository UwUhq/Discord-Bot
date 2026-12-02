module.exports = {
    name: 'blacklistrank',
    description: "Manage the server rank blacklist (blr)",
    usage: 'blacklistrank [user]',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: true,
    dev: false,
    aliases: ['blr', 'blrank', 'blacklistr', 'blacklistrank'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const data = await client.schema.guild.get(client, message.guild);

        if (data.blacklistrank === undefined) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().reset[lang.current]}**`);
        };

        if (!message.author) {
            await client.command.list.manager(client, message, lang, this.name);
        } else {
            const user = await client.command.get.user(client, message, args[0], 'user');

            if (user === null) return await client.command.list.list(client, message, lang, this.name);

            const Entry = await client.command.list.entry(client, message, user, this.name);

            if (Entry) {
                return await client.command.list.remove(client, message, lang, args, this.name);
            };

            return await client.command.list.add(client, message, lang, args, this.name);
        };
    }
};
