module.exports = {
    name: 'emoji',
    description: "Display detailed information about an emoji",
    usage: 'emoji [emoji]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['public', 'ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'emoji', description: 'emoji', required: true, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const emojiArg = await client.command.get.string(client, message, args[0], 'emoji');

        if (!emojiArg) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].emoji[lang.current]}**`);
        }

        const emojiInfo = async (message, emojiArg) => {
            const customEmojiRegex = /<a?:(\w+):(\d+)>/;
            const discordStandardEmojiRegex = /^\p{Extended_Pictographic}$/u;

            let imageUrl = null;
            let emojiId = null;
            let createdAt = null;

            const match = emojiArg.match(customEmojiRegex);
            if (match) {
                emojiId = match[2];

                const gifUrl = `https://cdn.discordapp.com/emojis/${emojiId}.gif`;
                const pngUrl = `https://cdn.discordapp.com/emojis/${emojiId}.png`;

                async function urlExists(url) {
                    try {
                        const response = await fetch(url, { method: 'HEAD' });
                        return response.ok;
                    } catch (error) {
                        return false;
                    }
                }

                if (await urlExists(gifUrl)) {
                    imageUrl = gifUrl;
                } else if (await urlExists(pngUrl)) {
                    imageUrl = pngUrl;
                }

                const emoji = message.guild.emojis.cache.get(emojiId);
                if (emoji) {
                    createdAt = emoji.createdAt ? emoji.createdAt.getTime() : null;
                }

                return { imageUrl, emojiId, createdAt, isCustom: true };
            } else if (discordStandardEmojiRegex.test(emojiArg)) {
                return { isCustom: false, emojiUnicode: emojiArg, emojiType: "Discord standard" };
            }

            return { isCustom: false, emojiUnicode: null }
        };

        const emoji = await emojiInfo(message, emojiArg);

        if (!emoji.isCustom && emoji.emojiUnicode === null) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].invalid[lang.current]}**`);
        }

        if (emoji.emojiUnicode) {
            return await client.command.set.message(client, message, `\`📋\` **${client.schema.path().command[this.category][this.name].unicode[lang.current]}:** \\${emojiArg}`);
        }

        const emojiDetail = {
            createdAt: `\`🕖\`${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]} ${emoji.createdAt !== null ? `<t:${Math.floor(new Date(emoji?.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(emoji?.createdAt).getTime() / 1000)}:T>` : 'N/A'}`,
            id: `> - ${client.schema.path().id[lang.current]}: ${emoji.emojiId}`,
        }

        const embed = {
            title: client.schema.path().command[this.category][this.name].embed.title[lang.current],
            description: `**${Object.values(emojiDetail).join('\n')}**`,
            color: color,
            thumbnail: { url: emoji.imageUrl },
            image: { url: 'attachment://pipip.png' }
        };

        try {
            message.reply({ embeds: [embed] });
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
