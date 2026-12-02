module.exports = {
    name: 'user',
    description: "Display detailed information about a user",
    usage: 'user [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6 },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const user = await client.command.get.user(client, message, args[0], 'user') || message.user;
        const member = await message?.guild?.members?.fetch(user.id).catch(() => null);

        let status = 'offline';
        let platformText = 'Inconnu';
        let statusText = 'Inconnu';

        if (member) {
            status = member.presence?.status || 'offline';
            statusText = status.toUpperCase();

            const platform = member.presence?.clientStatus ?? {};
            platformText = platform.desktop ? 'Desktop' : platform.mobile ? 'Mobile' : platform.web ? 'Web' : 'Inconnu';
        }

        const backgroundUrl = client.path.resolve(__dirname, '../../../assets/images/background.png');

        const buffer = await client.arts.profileImage(user.id, {
            badgesFrame: true,
            moreBackgroundBlur: false,
            backgroundBrightness: 1,
            presenceStatus: status,
            squareAvatar: true,
            customBackground: backgroundUrl
        });

        const imageAttachment = new client.AttachmentBuilder(buffer, { name: 'profile-image.png' });

        const embed = {
            title: client.schema.path().command[this.category][this.name].title[lang.current].replace("<user>", user.tag),
            footer: { text: `${client.schema.path().id[lang.current]}: ${user.id}` },
            image: { url: 'attachment://profile-image.png' },
            color: color,
        };

        const component = { type: 1, components: [{
            type: 2,
            label: client.schema.path().command[this.category][this.name].label[lang.current],
            style: 5,
            url: `discord://-/users/${user.id}`,
        }]};

        try {
            await message.reply({ embeds: [embed], components: [component], files: [imageAttachment] });
        } catch(error) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
