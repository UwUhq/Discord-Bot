module.exports = {
    name: 'interactionCreate',
    async run (client, interaction) {
        try {
            if (!interaction.isCommand()) return;

            if (interaction.guildId === null || !interaction?.guild) {
                return interaction.reply({
                    embeds: [{
                        description: "`❌` **This command is not available in direct messages.**",
                        color: 3092790,
                    }],
                    ephemeral: true
                });
            };

            await interaction.deferReply();

            interaction.reply = async function (options) {
                if (!interaction.deferred && !interaction.replied) {
                    try {
                        await interaction.deferReply();
                    } catch(error) { await client.error.event(client, { name: this.name }, error); };
                };
                return interaction.editReply(options);
            };

            if (interaction.commandType === 2 || interaction.commandType === 3) {
                interaction.author = interaction.user;
            }

            const data = await client.schema.guild.get(client, interaction.guild);

            const color = data.color;
            const prefix = data.prefix;
            const lang = data.lang;

            const cmd = client.globalCommand.get(interaction.commandName);
            if (!cmd) {
                return client.command.set.message(client, interaction, `\`❌\` **${client.schema.path().nocommand[lang.current]}**`);
            }

            const args = [];
            for (let option of interaction.options.data) {
                if (option.type === client.optionsTypes.SUB_COMMAND) {
                    if (option.name) args.push(option.name);
                    option.options?.forEach((x) => {
                        if (x.value) args.push(x.value);
                    });
                } else if (option.value) args.push(option.value);
            };

            await client.command.execute(client, interaction, lang, color, prefix, args, cmd);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    }
};
