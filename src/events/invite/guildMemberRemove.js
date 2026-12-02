module.exports = {
    name: 'guildMemberRemove',
    async run(client, member) {
        try {
            const guild = member.guild;
            let data = await client.schema.guild.get(client, guild);

            let entry = data.tracker.inviter.findIndex(invite => invite.user === member.id);
            if (entry === -1) {
                data.tracker.inviter.push({
                    join: 0, leave: 1, user: member.id, leaveAt: Date.now(),
                });
            } else {
                data.tracker.inviter[entry].leave += 1;
                data.tracker.inviter[entry].leaveAt = Date.now();
            }

            await client.schema.guild.update(client, guild, data);
            await client.module.register.invite(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
