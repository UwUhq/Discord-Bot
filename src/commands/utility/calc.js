module.exports = {
    name: 'calc',
    description: "Evaluate math expressions and equations",
    usage: 'calcul',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: ['calcul'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const rows = [
            { type: 1, components: [
                {
                    customId: 'clear',
                    type: 2,
                    style: 4,
                    label: "AC",
                },{
                    customId: '(',
                    type: 2,
                    style: 1,
                    label: "(",
                },{
                    customId: ')',
                    type: 2,
                    style: 1,
                    label: ")",
                },{
                    customId: '/',
                    type: 2,
                    style: 1,
                    label: "➗",
                }
            ]},{ type: 1, components: [
                {
                    customId: '7',
                    type: 2,
                    style: 2,
                    label: "7",
                },{
                    customId: '8',
                    type: 2,
                    style: 2,
                    label: "8",
                },{
                    customId: '9',
                    type: 2,
                    style: 2,
                    label: "9",
                },{
                    customId: '*',
                    type: 2,
                    style: 1,
                    label: "✖️",
                }
            ]},{ type: 1, components: [
                {
                    customId: '4',
                    type: 2,
                    style: 2,
                    label: "4",
                },{
                    customId: '5',
                    type: 2,
                    style: 2,
                    label: "5",
                },{
                    customId: '6',
                    type: 2,
                    style: 2,
                    label: "6",
                },{
                    customId: '-',
                    type: 2,
                    style: 1,
                    label: "➖",
                }
            ]},{ type: 1, components: [
                {
                    customId: '1',
                    type: 2,
                    style: 2,
                    label: "1",
                },{
                    customId: '2',
                    type: 2,
                    style: 2,
                    label: "2",
                },{
                    customId: '3',
                    type: 2,
                    style: 2,
                    label: "3",
                },{
                    customId: '+',
                    type: 2,
                    style: 1,
                    label: "➕",
                }
            ]},{ type: 1, components: [
                {
                    customId: 'backspace',
                    type: 2,
                    style: 1,
                    label: "⬅️",
                },{
                    customId: '0',
                    type: 2,
                    style: 2,
                    label: "0",
                },{
                    customId: '.',
                    type: 2,
                    style: 1,
                    label: ".",
                },{
                    customId: 'result',
                    type: 2,
                    style: 3,
                    label: "=",
                }
            ]},
        ];

        const msg = await message.reply({
            components: rows,
            embeds: [{
                description: "```\n                                  ‎\n                                  ‎\n```",
                color: color
            }],
        });

        let datadata = "";

        const action = { author: message.user.id, command: this.name, createdAt: Date.now() };
        await client.command.update.action(client, message.guild, action);
        const collector = msg.createMessageComponentCollector({ filter: interaction => interaction.message.id === msg.id });
        let timeoutDuration = 60000;
        let timeout;
        function startTimeout() { timeout = setTimeout(async () => { const disabledComponents = await client.component.disable(msg); try { await msg.edit({ components: disabledComponents }); } catch {} }, timeoutDuration); }
        startTimeout();

        collector.on('collect', async (i) => {
            if (i.user.id !== message.user.id) {
                await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color }], ephemeral: true });
                return i.deferUpdate();
            }
            await i.message.edit({ components: [await client.component.load()] });

            let extra = "";

            if (i.customId === "result") {
                try {
                    datadata = client.math.evaluate(datadata).toString();
                } catch (error) {
                    await client.error.event(client, { name: this.name }, error);
                    extra = "";
                    datadata = client.schema.path().command[this.category][this.name].error[lang.current];
                }
            } else if (i.customId === "clear") {
                datadata = "                                  ‎";
                extra = ""
            } else if (i.customId === "backspace") {
                datadata = datadata.slice(0, datadata.length - 2);
            } else {
                const lc = datadata[datadata.length - 1];

                datadata += `${(
                    (parseInt(i.customId) == i.customId || i.customId === ".")
                    &&
                    (lc == parseInt(lc) || lc === ".")
                ) || datadata.length === 0 ? "" : " "}` + i.customId;
            }

            i.update({
                components: rows,
                embeds: [{
                    color: color,
                    description: `\`\`\`\n${datadata || extra}\n                                  ‎\n\`\`\``
                }]
            })
        });
    },
};
