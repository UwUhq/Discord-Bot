module.exports = {
    name: 'messageCreate',
    async run (client, message) {
        try {
            if (!message.guild) return;
            if (message.author.bot) return;
            if (message.channel.type === 'DM') return;

            const data = await client.schema.guild.get(client, message.guild);

            const color = data.color;
            const prefix = data.prefix;
            const lang = data.lang;

            if (message.content.match(new RegExp(`^<@!?${client.user.id}>( |)$`))) {

                return message.reply({
                    embeds: [{
                        description: `**${client.schema.path().prefix[lang.current].replace("<prefix>", `[\`${prefix}\`](https://discord.com/oauth2/authorize?client_id=${client.user.id})`)}**`,
                        color
                    }]
                });
            }

            if (!message.content.startsWith(prefix)) return;
            const args = message.content.slice(prefix.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();
            const cmd = client.globalCommand.get(commandName);
            if (!cmd) return;

            message.user = message.author;
            await message.channel.sendTyping();
            await client.command.execute(client, message, lang, color, prefix, args, cmd);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };

    }
};
