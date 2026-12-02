module.exports = {
    name: 'guildMemberAdd',
    async run(client, member) {
        try {
            const guild = member.guild;
            if (!guild) return;

            const module = 'blacklist';
            const data = await client.schema.guild.get(client, guild);

            if (data.blacklist === undefined) return;

            const allowed = await client.command.list.entry(client, member, member, module);

            if (!allowed) return;

            await new Promise(resolve => setTimeout(resolve, 2000));

            try {
                member.ban({ reason: client.schema.path().command.list.reason[data.lang.current] });
            } catch(error) {
                await client.error.event(client, { name: this.name }, error);
            };
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    },
};
