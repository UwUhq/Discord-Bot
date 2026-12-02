module.exports = {
    name: 'setupemojis',
    description: 'Upload all custom bot emojis to a server and save their IDs for reuse',
    usage: 'setupemojis [server|application]',
    permission: ['Administrator'],
    category: 'owner',
    perm: [],
    context: false,
    dev: false,
    aliases: ['loademojis', 'emojis-setup'],
    dm: false,
    type: 1,
    options: [
        {
            name: 'target',
            description: 'Upload destination (server or application)',
            required: false,
            type: 3,
            choices: [
                { name: 'server', value: 'server' },
                { name: 'application', value: 'application' },
            ],
        },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const localeText = client.schema.path().command?.owner?.setupemojis;
        const targetArg = (await client.command.get.string(client, message, args[0], 'target')) || 'server';
        const target = targetArg.toLowerCase() === 'application' ? 'application' : 'server';

        if (target === 'server' && !message.guild.members.me.permissions.has('ManageEmojisAndStickers')) {
            return client.command.set.message(
                client,
                message,
                `\`❌\` **${localeText?.missingPerm?.[lang.current] || 'Missing Manage Emojis and Stickers permission.'}**`
            );
        }

        const total = Object.keys(client.emoji.manifest).length;
        const statusMsg = await message.reply({
            embeds: [{
                color,
                title: `・${localeText?.title?.[lang.current] || 'Custom Emoji Setup'}`,
                description: (localeText?.starting?.[lang.current] || 'Uploading <total> custom emojis to **<target>**... Please wait.')
                    .replace('<total>', total)
                    .replace('<target>', target),
            }],
        });

        const result = target === 'application'
            ? await client.emoji.uploadToApplication(client, client.db)
            : await client.emoji.uploadToGuild(message.guild, client.db);

        const summaryLines = [
            `• **${localeText?.total?.[lang.current] || 'Total'}:** \`${result.total}\``,
            `• **${localeText?.uploaded?.[lang.current] || 'Uploaded'}:** \`${result.uploaded}\``,
            `• **${localeText?.reused?.[lang.current] || 'Already present (reused)'}:** \`${result.skipped}\``,
            `• **${localeText?.failed?.[lang.current] || 'Failed'}:** \`${result.failed}\``,
        ];

        if (result.errors.length > 0) {
            summaryLines.push(
                '',
                `⚠️ **${localeText?.note?.[lang.current] || 'Note'}:** ${result.errors.join(' | ')}`,
                `-# ${localeText?.tip?.[lang.current] || 'Tip: Discord Level 0 servers allow 50 static emojis. Use a boosted server or run with target: application (2,000 slots).'}`
            );
        } else {
            summaryLines.push(
                '',
                `✅ ${localeText?.saved?.[lang.current] || 'All emoji IDs have been saved to config/emojis.json and the database.'}`
            );
        }

        const resultEmbed = {
            color,
            title: `・${localeText?.title?.[lang.current] || 'Custom Emoji Setup'}`,
            description: summaryLines.join('\n'),
        };

        await statusMsg.edit({ embeds: [resultEmbed] }).catch(async () => {
            await message.channel.send({ embeds: [resultEmbed] }).catch(() => null);
        });
    },
};
