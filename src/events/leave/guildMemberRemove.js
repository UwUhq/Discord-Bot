module.exports = {
    name: 'guildMemberRemove',
    async run(client, member) {
        try {
            const guild = member.guild;
            if (!guild) return;

            const module = "leave"
            const data = await client.schema.guild.get(client, guild);

            if (data?.[module] === undefined || !data?.[module]?.channel?.state) return;

        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    },
};
