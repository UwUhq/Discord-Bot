module.exports = {
    name: 'interactionCreate',
    async run(client, interaction) {
        try {

            if (!interaction.isButton() || !interaction.customId) return;

            const allow = async (module) => {

                const entry = async (wish) => {
                    let data = await client.schema.guild.get(client, guild);
                    const index = data[wish].findIndex(entry => entry.target === interaction.user.id);

                    if (index === -1) {
                        return false;
                    }
                    return true;
                };

                const isOwner = interaction.guild.ownerId === interaction.user.id;

                if(isOwner) {
                    zizi = true;
                }

                if(module.authorized?.includes("OWNERLIST")) {
                    if (await entry('OWNERLIST')) {
                        zizi = true;
                    }
                }

                if(module.authorized?.includes("WHITELIST")) {
                    if (await entry('WHITELIST')) {
                        zizi = true;
                    }
                }

                return zizi;
            }

            if (interaction.customId.startsWith('reset_')) {
                let data = await client.schema.guild.get(client, interaction.guild);

                const allowed = allow(data.config.permissions)

                if (allowed) {
                    return client.command.set.message(client, interaction, `\`❌\` **${client.schema.path().permission.user[data.lang.current]}**`);
                }

                const module = interaction.customId.split('_')[1];
                let entry = data.button.find(entry => entry.module === module);
                await Promise.all(entry.roles.map(async (roles) => {
                    let role = interaction.guild.roles.cache.get(roles.id);
                    if (!role) return;

                    try {
                        await role.setPermissions(roles.permissions);
                    } catch (error) {
                        await client.error.event(client, { name: this.name }, error);
                    }

                    data.button.splice(entry, 1);
                    await client.schema.guild.update(client, interaction.guild, data);
                }));

                const disabledComponents = await client.component.disable(interaction.message);
                await interaction.message.edit({ components: disabledComponents });
                await interaction.deferUpdate();
            }
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    },
};
