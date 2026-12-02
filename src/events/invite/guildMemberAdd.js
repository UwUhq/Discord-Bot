module.exports = {
    name: 'guildMemberAdd',
    async run(client, member) {
        try {
            const guild = member.guild;

            let data = await client.schema.guild.get(client, guild);
            const fetch = await guild.invites.fetch();

            const inv = fetch.find(inv => {
                const invite = data.tracker.invites.find(i => i.code === inv.code);
                if (invite) {
                    return invite.uses < inv.uses;
                }
                return false;
            });

            const hasVanityURL = guild.features.includes("VANITY_URL");

            let entry = data.tracker.inviter.findIndex(invite => invite.user === member.id);
            if (entry === -1) {
                data.tracker.inviter.push({
                    join: 1, leave: 0, user: member.id, joinAt: Date.now(),
                    inviter: inv ? inv.inviter.id : hasVanityURL ? "vanity" : "unknown",
                });
            } else {
                data.tracker.inviter[entry].join += 1;
                data.tracker.inviter[entry].joinAt = Date.now();
                data.tracker.inviter[entry].inviter = inv ? inv.inviter.id : hasVanityURL ? "vanity" : "unknown";
            };

            await client.schema.guild.update(client, guild, data);
            await client.module.register.invite(client, guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
