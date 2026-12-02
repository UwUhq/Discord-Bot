const emojiService = require('../services/EmojiService');
const path = require('path');
const appRoot = require('app-root-path');
const axios = require('axios');
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelSelectMenuBuilder,
    ChannelType,
    ComponentType,
    PermissionsBitField,
    REST,
    RoleSelectMenuBuilder,
    Routes,
    StringSelectMenuBuilder,
    UserSelectMenuBuilder,
} = require('discord.js');

module.exports = {
setting: {
    embed: async (client, lang, data, message, color) => {
        const settingsDetails = {
            style: client.schema.path().command.administrator.setting.embeds.fields.value.style[data.lang.current].replace("<style>", client.schema.path().command.administrator.setting.response.style[data.messages.style.current][data.lang.current]),
            response: client.schema.path().command.administrator.setting.embeds.fields.value.response[data.lang.current].replace("<response>", client.schema.path().command.administrator.setting.response.response[data.messages.response.current][data.lang.current]),
            prefix: client.schema.path().command.administrator.setting.embeds.fields.value.prefix[data.lang.current].replace("<prefix>", data.prefix),
            lang: client.schema.path().command.administrator.setting.embeds.fields.value.lang[data.lang.current].replace("<lang>", client.schema.path().command.administrator.setting.response.lang[data.lang.current][data.lang.current]),
            color: client.schema.path().command.administrator.setting.embeds.fields.value.color[data.lang.current].replace("<color>", data.color),
            permission: client.schema.path().command.administrator.setting.embeds.fields.value.permission[data.lang.current].replace("<permission>", data.messages.permission ? '✅' : '❌'),
        };

        return {
            color,
            title: client.schema.path().command.administrator.setting.embeds.title[data.lang.current],
            image: { url: 'attachment://embed-banner.png' },
            fields: [{ name: client.schema.path().command.administrator.setting.embeds.fields.name[data.lang.current], value: `\`\`\`css\n${Object.values(settingsDetails).join('\n')}\`\`\`` }]
        };
    },
    component: async (client, lang, data, message, boolean) => {
        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let styleMenu = {
            type: 3,
            customId: "style",
            placeholder: client.schema.path().command.administrator.setting.components.styleMenu.placeholder[data.lang.current],
            minValues: 1,
            maxValues: 1,
            options: (await Promise.all(data.messages.style.actions.map(async (action) => ({
                label: client.schema.path().command.administrator.setting.response.style[action][data.lang.current],
                value: action,
                default: action === data.messages.style.current,
            })))).filter(Boolean)
        };
        menus.push(styleMenu);

        let responseMenu = {
            type: 3,
            customId: "response",
            placeholder: client.schema.path().command.administrator.setting.components.responseMenu.placeholder[data.lang.current],
            minValues: 1,
            maxValues: 1,
            options: (await Promise.all(data.messages.response.actions.map(async (action) => ({
                label: client.schema.path().command.administrator.setting.response.response[action][data.lang.current],
                value: action,
                default: action === data.messages.response.current,
            })))).filter(Boolean)
        };
        menus.push(responseMenu);

        let langMenu = {
            type: 3,
            customId: "lang",
            placeholder: client.schema.path().command.administrator.setting.components.langMenu.placeholder[data.lang.current],
            minValues: 1,
            maxValues: 1,
            options: (await Promise.all(data.lang.available.map(async (lang) => {
                return {
                    label: client.schema.path()?.command?.administrator?.setting?.response?.lang[data.lang.current]?.[lang],
                    value: lang,
                    default: lang === data.lang.current,
                    emoji: { id: `${client.schema.path()?.command?.administrator?.setting?.response?.emojis[lang]}` }
                };
            }))).filter(Boolean)
        };
        menus.push(langMenu);

        let color = {
            type: 2,
            style: 2,
            customId: "color",
            label: client.schema.path().command.administrator.setting.components.color.label[data.lang.current],
            emoji: emojiService.toComponent('color_palette')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, color);

        let prefix = {
            type: 2,
            style: 2,
            customId: "prefix",
            label: client.schema.path().command.administrator.setting.components.prefix.label[data.lang.current],
            emoji: emojiService.toComponent('prefix_tag')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, prefix);

        let permission = {
            type: 2,
            style: 2,
            customId: "permission",
            label: client.schema.path().command.administrator.setting.components.permission.label[data.lang.current],
            emoji: emojiService.toComponent('permission_lock')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, permission);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));
        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    componentLog: async () => {
        const rowChannel = new ActionRowBuilder().addComponents(
            new ChannelSelectMenuBuilder()
                .setCustomId('logChannel')
                .setPlaceholder('Select a channel')
                .setMinValues(1)
                .setMaxValues(1)
                .addChannelTypes(ChannelType.GuildText)
        );

        const rowChannel2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('return')
                .setStyle(2)
                .setEmoji(emojiService.toComponent('return_back'))
        );

        return [rowChannel, rowChannel2]
    },
},
panel: {
    embed: async (client, lang, antiraid, module, message, color) => {
        const noallowsLink = antiraid[module].link?.noauthorized ? (antiraid[module].link.noauthorized.map(style => `   ・ ${client.schema.path().command.administrator.panel.sanction[style][lang.current]}`).join('\n')) : '';
        const allowsList = await Promise.all(antiraid[module].bypass?.authorized?.map(async (allow) => { return `   ・ ${client.schema.path().command.administrator.panel.sanction[allow][lang.current].replace("<count>", await client.build.countAllow(client, allow, message, antiraid[module]))}`; }));
        const duration = (antiraid[module].type.includes('TIMEOUT') || antiraid[module].type === 'TIMEOUT') ? `\n   ・ ${client.schema.path().command.administrator.panel.embeds.fields.value.duration[lang.current]}: ${await client.build.formatTime(antiraid[module].duration, client, lang)}` : '';
        const action =  antiraid[module]?.react ? antiraid[module]?.react === "NONE" ? "" : `\n   ・ ${client.schema.path().command.administrator.panel.action[antiraid[module].react][lang.current]} ${antiraid[module]?.destined ? client.schema.path().command.administrator.panel.action[antiraid[module].destined][lang.current] : ""}` : ""
        const sanction = antiraid[module]?.type === "NONE" ? "" : `\n   ・ ${client.schema.path().command.administrator.panel.sanction[antiraid[module].type][lang.current]}${duration}`

        const settingsDetails = {
            state: client.schema.path().command.administrator.panel.embeds.fields.value.state[lang.current].replace("<state>", antiraid[module].state ? '✅' : '❌') + '\n',
            permission: antiraid[module].permission ? client.schema.path().command.administrator.panel.embeds.fields.value.permission[lang.current].replace("<state>", antiraid[module].permission.state ? '🔒' : '🔓') + '\n' : '',
            automod: antiraid[module].automod ? client.schema.path().command.administrator.panel.embeds.fields.value.automod[lang.current].replace("<state>", antiraid[module].automod.state ? '✅' : '❌') + '\n' : '',
            action: antiraid[module].react || antiraid[module].type ? client.schema.path().command.administrator.panel.embeds.fields.value.action[lang.current].replace("<react>", antiraid[module]?.type === "NONE" && antiraid[module]?.react === "NONE" ? `\n   ・ ${client.schema.path().command.administrator.panel.sanction.NONE[lang.current]}` : action+sanction) + '\n' : '',
            allow: antiraid[module].bypass ? client.schema.path().command.administrator.panel.embeds.fields.value.allow[lang.current].replace("<allow>", `\n${allowsList.length > 0 ? allowsList.join('\n') : `   ・ ${client.schema.path().command.administrator.panel.count.owner[lang.current]} (${client.schema.path().id[lang.current]}: ${message.guild.ownerId})`}`) + '\n' : '',
            time: antiraid[module].time ? client.schema.path().command.administrator.panel.embeds.fields.value.time[lang.current].replace("<time>", await client.build.formatTime(antiraid[module].time, client, lang)) + '\n' : '',
            ignored: antiraid[module].ignored ? client.schema.path().command.administrator.panel.embeds.fields.value.ignored[lang.current].replace("<channel>", `${antiraid[module].ignored.length} ${client.schema.path().command.administrator.panel.count.channel[lang.current]}${antiraid[module].ignored.length > 1 ? client.schema.path().command.administrator.panel.count.channels[lang.current] : ''}`) + '\n' : '',
            count: antiraid[module].count ? `${client.schema.path().command.administrator.panel.count[module][lang.current]}: ${antiraid[module].count}` + '\n' : '',
            included: antiraid[module].link ? client.schema.path().command.administrator.panel.embeds.fields.value.included[lang.current].replace("<set>", `\n${noallowsLink}`) + '\n' : ''
        };

        return {
            color: color,
            title: `・${client.schema.path().command.administrator.panel.module[module][lang.current]}`,
            image: { url: antiraid[module].state === true ? 'attachment://status-bar-green.jpg' : antiraid[module].state === false ? 'attachment://status-bar-red.jpg' : 'attachment://embed-banner.png' },
            fields: [
                { name: client.schema.path().command.administrator.panel.embeds.fields.name[lang.current], value: `\`\`\`css\n${Object.values(settingsDetails).join('')}\n\`\`\`` },
                { name: client.schema.path().command.administrator.panel.embeds.fields.name2[lang.current], value: message.guild.channels.cache.get(antiraid[module].log.channel) ? `\n\`\`\`py\n#${message.guild.channels.cache.get(antiraid[module].log.channel).name} (${client.schema.path().id[lang.current]}: ${message.guild.channels.cache.get(antiraid[module].log.channel).id})\`\`\`` : `\n\`\`\`ml\n${client.schema.path().command.administrator.panel.embeds.fields.value2.log[lang.current]}\`\`\`` },
            ]
        };
    },
    component: async (client, lang, antiraid, module, message, boolean) => {

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let moduleMenu = {
            type: 3, customId: "values", minValues: 1, maxValues: 1,
            placeholder: client.schema.path().command.administrator.panel.components.moduleMenu.placeholder[lang.current],
            options: (await Promise.all(Object.keys(antiraid).map(async (m) => ({
                label: client.schema.path().command.administrator.panel.module[m][lang.current],
                value: m,
                default: m === module,
                emoji: antiraid[m].state ? emojiService.toComponent('module_enabled') : emojiService.toComponent('module_disabled')
            })))).filter(Boolean)
        };
        menus.push(moduleMenu);

        if (antiraid[module]?.sanctions) {
            let sanctionsMenu = {
                type: 3, customID: "sanctions", minValues: 1, maxValues: 1,
                placeholder: client.schema.path().command.administrator.panel.components.sanctionsMenu.placeholder[lang.current],
                options: (await Promise.all(antiraid[module].sanctions.map(async (s) => ({
                    label: client.schema.path().command.administrator.panel.sanction[s][lang.current],
                    value: s,
                    default: s === antiraid[module].type,

                })))).filter(Boolean)
            };
            menus.push(sanctionsMenu);
        }

        if (antiraid[module]?.actions) {
            let sanctionsMenu = {
                type: 3, customID: "actions", minValues: 1, maxValues: 1,
                placeholder: client.schema.path().command.administrator.panel.components.actionsMenu.placeholder[lang.current],
                options: (await Promise.all(antiraid[module].actions.map(async (a) => ({

                    label: a === "NONE" ? `${client.schema.path().none[lang.current]}` : `${client.schema.path().command.administrator.panel.action[a][lang.current]} ${antiraid[module]?.destined ? client.schema.path().command.administrator.panel.action[antiraid[module].destined][lang.current] : ""}`,
                    value: a,
                    default: a === antiraid[module].react,

                })))).filter(Boolean)
            };
            menus.push(sanctionsMenu);
        }

        if (antiraid[module]?.bypass) {
            let bypassMenu = {
                type: 3, customID: "bypass", minValues: 0, maxValues: antiraid[module].bypass.actions.length,
                placeholder: client.schema.path().command.administrator.panel.components.bypassMenu.placeholder[lang.current],
                options: (await Promise.all(antiraid[module].bypass.actions.map(async (b) => ({
                    label: client.schema.path().command.administrator.panel.sanction[b][lang.current].replace("<count>", await client.build.countAllow(client, b, message, antiraid[module])),
                    value: b,
                    default: antiraid[module].bypass.authorized.includes(b),

                })))).filter(Boolean)
            };
            menus.push(bypassMenu);
        }

        let stateButton = {
            type: 2, style: 2, customID: "state",
            label: antiraid[module].state ? client.schema.path().command.administrator.panel.components.stateButton.label.disable[lang.current] : client.schema.path().command.administrator.panel.components.stateButton.label.enable[lang.current],
            emoji: antiraid[module].state ? emojiService.toComponent('state_enabled') : emojiService.toComponent('state_disabled')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, stateButton);

        let permissionButton = {
            type: 2, style: 2, customID: "permission", disabled: antiraid[module]?.permission ? false : true,
            label: client.schema.path().command.administrator.panel.components.permissionButton.label[lang.current],
            emoji: antiraid[module]?.permission?.state ? emojiService.toComponent('permission_enabled') : emojiService.toComponent('permission_disabled')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, permissionButton);

        if (antiraid[module]?.bypass?.authorized.includes("INDEPENDENT")) {
            let independentButton = {
                type: 2, style: 2, customID: "independent",
                label: client.schema.path().command.administrator.panel.components.independentButton.label[lang.current],
                emoji: emojiService.toComponent('user_independent')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, independentButton);
        };

        let buttonLogs = {
            type: 2, style: 2, customID: "logs",
            label: client.schema.path().command.administrator.panel.components.buttonLogs.label[lang.current],
            emoji: antiraid[module].log.state ? emojiService.toComponent('logs_enabled') : emojiService.toComponent('logs_disabled')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, buttonLogs);

        if (antiraid[module]?.log?.state) {
            let askLogs = {
                type: 2,  style: 1, customId: "managelog",
                label: client.schema.path().command.administrator.panel.components.askLogs.label[lang.current],
                emoji: emojiService.toComponent('logs_disabled')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, askLogs);
        }

        if (antiraid[module]?.link) {
            let included = {
                type: 2, style: 2, customID: "includs",
                label: client.schema.path().command.administrator.panel.components.included.label[lang.current],
                emoji: emojiService.toComponent('included_list')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, included);
        }

        if (antiraid[module]?.automod) {
            let automod = {
                type: 2, style: antiraid[module]?.automod.state ? 3 : 2, customID: "automod",
                label: client.schema.path().command.administrator.panel.components.automod.label[lang.current],
                emoji: emojiService.toComponent('automod_shield')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, automod);
        }

        if (antiraid[module]?.time) {
            let timeButton = {
                type: 2, style: 2, customID: "interval",
                label: client.schema.path().command.administrator.panel.components.timeButton.label[lang.current],
                emoji: emojiService.toComponent('timer_interval')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, timeButton);
        }

        if (antiraid[module]?.count) {
            let countButton = {
                type: 2, style: 2, customID: "maximum",
                label: client.schema.path().command.administrator.panel.components.countButton.label[lang.current],
                emoji: emojiService.toComponent('max_limit')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, countButton);
        }

        if (antiraid[module]?.ignored) {
            let ignoredButton = {
                type: 2, style: 2, customID: "ignored",
                label: client.schema.path().command.administrator.panel.components.ignoredButton.label[lang.current],
                emoji: emojiService.toComponent('ignored_channels')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, ignoredButton);
        }

        if ((antiraid[module]?.type.includes('TIMEOUT') || antiraid[module]?.type === 'TIMEOUT')) {
            let durationButton = {
                type: 2, style: 2, customID: "duration",
                label: client.schema.path().command.administrator.panel.components.durationButton.label[lang.current],
                emoji: emojiService.toComponent('duration_clock')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, durationButton);
        }

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    image: async (data) => {
        return data.state === true ? path.resolve(appRoot.path, 'assets/images/status-bar-green.jpg') : path.resolve(appRoot.path, 'assets/images/status-bar-red.jpg');
    },
    componentChannelLog: async (client, lang) => {
        const rowChannel = new ActionRowBuilder().addComponents( new ChannelSelectMenuBuilder().setCustomId('logChannel').setPlaceholder(client.schema.path().command.administrator.panel.components.componentChannel.setPlaceholder[lang.current]).setMinValues(1).setMaxValues(1).addChannelTypes(ChannelType.GuildText));
        const rowChannel2 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));
        return [rowChannel, rowChannel2]
    },
    componentChannelIgnored: async (client, lang, antiraid, module, message) => {
        let channelOptions = [];
        const validChannelIDs = antiraid[module].ignored.filter(channelID => channelID);
        if (validChannelIDs.filter(channelID => channelID).length > 0) {
            channelOptions = validChannelIDs.filter(channelID => channelID).map(channelID => {
                return { label: `${message.guild.channels.cache.get(channelID) ? message.guild.channels.cache.get(channelID).name : client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${channelID})`,  value: channelID, emoji: emojiService.toComponent('channel_icon') };
            }).filter(option => option.label && typeof option.value === 'string');
        }

        const rowChannel = new ActionRowBuilder().addComponents( new ChannelSelectMenuBuilder().setCustomId('IgnoredChannel').setPlaceholder(client.schema.path().command.administrator.panel.components.componentChannel.setPlaceholder[lang.current]).setMinValues(1).setMaxValues(Math.max(1, 25 - validChannelIDs.length)).addChannelTypes(ChannelType.GuildText).setDisabled(validChannelIDs.length >= 25));
        const rowChannel2 = new ActionRowBuilder().addComponents( new StringSelectMenuBuilder().setCustomId('RemoveIgnoredChannel').setMinValues(0).setMaxValues(validChannelIDs.length < 1 ? 1 : validChannelIDs.length).setPlaceholder(validChannelIDs.length > 0 ? client.schema.path().command.administrator.panel.components.componentChannel.setPlaceholder[lang.current] : client.schema.path().command.administrator.panel.components.componentChannel.notChannel[lang.current]).addOptions(channelOptions.length > 0 ? channelOptions : [{ label: client.schema.path().command.administrator.panel.components.componentChannel.notChannel[lang.current], value: 'none' }]) .setDisabled(validChannelIDs.length === 0));
        const rowChannel3 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));

        return [rowChannel, rowChannel2, rowChannel3]
    },
    componentIndependent: async (client, lang, antiraid, module, message) => {
        let userOptions = [];
        const validUserIDs = antiraid[module]?.bypass?.independent.filter(userID => userID);
        if (validUserIDs.length > 0) {
            userOptions = validUserIDs.map(userID => {
                const userTag = message.guild.members.cache.get(userID) ? message.guild.members.cache.get(userID).user.tag : client.schema.path().unknown[lang.current]
                return { label: `${userTag} (${client.schema.path().id[lang.current]}: ${userID})`, value: userID, emoji: emojiService.toComponent('user_independent') };
            }).filter(option => option.label && typeof option.value === 'string');
        }

        const rowUser = new ActionRowBuilder().addComponents( new UserSelectMenuBuilder().setCustomId('IndependentUser').setPlaceholder(client.schema.path().command.administrator.panel.components.componentUser.setPlaceholder[lang.current]).setMinValues(0).setMaxValues(Math.max(1, 25 - validUserIDs.length)).setDisabled(validUserIDs.length >= 25));
        const rowUser2 = new ActionRowBuilder().addComponents( new StringSelectMenuBuilder().setCustomId('RemoveIndependentUser').setMinValues(0).setMaxValues(validUserIDs.length < 1 ? 1 : validUserIDs.length).setPlaceholder(validUserIDs.length > 0 ? client.schema.path().command.administrator.panel.components.componentUser.setPlaceholder[lang.current] : client.schema.path().command.administrator.panel.components.componentUser.notUser[lang.current]).addOptions(userOptions.length > 0 ? userOptions : [{ label: client.schema.path().command.administrator.panel.components.componentUser.notUser[lang.current], value: 'none' }]) .setDisabled(validUserIDs.length === 0));
        const rowUser3 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));

        return [rowUser, rowUser2, rowUser3]
    },
},
applications: {
    embed: async (client, lang, message, color) => {
        const guild = await message.guild.commands.fetch();
        const botDetails = {
            user: `${client.schema.path().command.owner.applications.embeds.fields.value.user[lang.current].replace("<user>", guild.filter(cmd => cmd.type === 2).size)}${guild.filter(cmd => cmd.type === 2).size > 1 ? client.schema.path().commands[lang.current] : ''} ${client.schema.path().user[lang.current]}\n`,
            message: `${client.schema.path().command.owner.applications.embeds.fields.value.message[lang.current].replace("<message>", guild.filter(cmd => cmd.type === 3).size)}${guild.filter(cmd => cmd.type === 3).size > 1 ? client.schema.path().commands[lang.current] : ''} ${client.schema.path().message[lang.current]}\n`,
        };

        return {
            color: color,
            title: client.schema.path().command.owner.applications.embeds.title[lang.current],
            image: { url: 'attachment://embed-banner.png' },
            description: `\`\`\`ansi\n[2;34m${client.schema.path().command.owner.applications.embeds.description[lang.current]}[0m\`\`\``,
            fields: [{ name: client.schema.path().command.owner.applications.embeds.fields.name[lang.current], value: `\`\`\`prolog\n${Object.values(botDetails).join('')}\`\`\`` }]
        };
    },
    component: async (client, lang, app, boolean) => {

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let actionMenu = {
            type: 3,
            customId: "actionMenu",
            placeholder: client.schema.path().command.owner.applications.components.actionMenu.placeholder[lang.current],
            minValues: 1,
            maxValues: 1,
            options: [
                {
                    label: client.schema.path().command.owner.applications.components.actionMenu.options.USER.label[lang.current],
                    description: client.schema.path().command.owner.applications.components.actionMenu.options.USER.description[lang.current],
                    value: 'USER',
                    default: app === 'USER'
                },
                {
                    label: client.schema.path().command.owner.applications.components.actionMenu.options.MESSAGE.label[lang.current],
                    description: client.schema.path().command.owner.applications.components.actionMenu.options.MESSAGE.description[lang.current],
                    value: 'MESSAGE',
                    default: app === 'MESSAGE'
                },
            ]
        };

        menus.push(actionMenu);

        let valuesMenu = {
            type: 3,
            customID: "editCommands",
            placeholder: client.schema.path().command.owner.applications.components.editCommands.placeholder[lang.current],
            options: [
                {
                    label: client.schema.path().command.owner.applications.components.editCommands.options.create.label[lang.current],
                    value: "create",
                    description: client.schema.path().command.owner.applications.components.editCommands.options.create.description[lang.current],
                },
                {
                    label: client.schema.path().command.owner.applications.components.editCommands.options.delete.label[lang.current],
                    value: "delete",
                    description: client.schema.path().command.owner.applications.components.editCommands.options.delete.description[lang.current],
                },
            ]
        };

        menus.push(valuesMenu);

        menus = await Promise.all(menus.map(async r => {
            return {
                type: 1,
                components: [r]
            };
        }));

        return menus;
    },
},
serverlist: {
    embed: async (client, lang, color, page, itemsPerPage) => {
        const { totalEntries, totalPages, serversInList } = await client.build.serverlist.paginationData(client, page, itemsPerPage);

        let content = "";
        await Promise.all(serversInList.map(async guild => { content += `- ${guild.name} (${client.schema.path().id[lang.current]}: ${guild.id})\n`; }));

        if (!content) {
            content = client.schema.path().command.owner.serverlist.embeds.fields.value.none[lang.current];
        }

        return {
            color: color,
            fields: [{ name: client.schema.path().command.owner.serverlist.embeds.fields.name[lang.current].replace("<server>", totalEntries.length), value: `\`\`\`md\n${content}\n\`\`\`` }]
        };
    },
    componentMenu: async (client, lang, page, totalPages, serversInList, boolean) => {
        let prevPage = new ButtonBuilder().setCustomId("prev").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
        let removeMenu = new ButtonBuilder().setCustomId("leavemenu").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('remove_minus')).setDisabled(serversInList.length === 0);
        let nextPage = new ButtonBuilder().setCustomId("next").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);
        let pageList = new ButtonBuilder().setCustomId("page").setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
        let info = new ButtonBuilder().setCustomId("infomenu").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('search_info')).setDisabled(serversInList.length === 0);

        return [ new ActionRowBuilder().addComponents(prevPage, info, pageList, removeMenu, nextPage) ];
    },
    componentInfoMenu: async (client, lang, page, totalPages, serversInList, boolean) => {
        const removeMenu = new StringSelectMenuBuilder().setCustomId('info').setPlaceholder(client.schema.path().command.owner.serverlist.components.serverMenu.Placeholder[lang.current]).setMinValues(0).setMaxValues(1).addOptions(await Promise.all(serversInList.map(async guild => { return { label: `${guild.name} (ID: ${guild.id})`, value: `${guild.id}` }; })));
        const pageList = new ButtonBuilder().setCustomId("page").setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
        const returnMenu = new ButtonBuilder().setCustomId("return").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.toComponent('return_back'));
        const prevPage = new ButtonBuilder().setCustomId("previnfo").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
        const nextPage = new ButtonBuilder().setCustomId("nextinfo").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);

        return [ new ActionRowBuilder().addComponents(removeMenu), new ActionRowBuilder().addComponents(pageList, returnMenu, prevPage, nextPage) ];
    },
    componentLeaveMenu: async (client, lang, page, totalPages, serversInList, boolean) => {
        const removeMenu = new StringSelectMenuBuilder().setCustomId('leave').setPlaceholder(client.schema.path().command.owner.serverlist.components.serverMenu.Placeholder[lang.current]).setMinValues(0).setMaxValues(serversInList.length).addOptions(await Promise.all(serversInList.map(async guild => { return { label: `${guild.name} (ID: ${guild.id})`, value: `${guild.id}` }; })));
        const pageList = new ButtonBuilder().setCustomId("page").setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
        const returnMenu = new ButtonBuilder().setCustomId("return").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.toComponent('return_back'));
        const clear = new ButtonBuilder().setCustomId("clear").setStyle(ButtonStyle.Primary).setEmoji(emojiService.toComponent('delete_trash'));
        const prevPage = new ButtonBuilder().setCustomId("prevleave").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
        const nextPage = new ButtonBuilder().setCustomId("nextleave").setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);

        return [ new ActionRowBuilder().addComponents(removeMenu), new ActionRowBuilder().addComponents(pageList, returnMenu, clear, prevPage, nextPage) ];
    },
    paginationData: async (client, page, itemsPerPage) => {
        const totalEntries = Array.from(client.guilds.cache.values());
        const totalPages = Math.ceil(totalEntries.length / itemsPerPage);
        const start = (page - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const serversInList = totalEntries.slice(start, end);

        return { totalEntries, totalPages, serversInList };
    },
    leaveAll: async (client, message) => {
        const currentGuildId = message.guild.id;
        const allGuilds = await client.guilds.fetch();
        const guildsToLeave = allGuilds.filter(guild => guild.id !== currentGuildId);
        await Promise.all(guildsToLeave.map(async guild => { try { await guild.leave(); } catch (error) { console.log(`Failed to leave server ${guild.name}: ${error.message}`); } }));

        return guildsToLeave;
    },
},
action: {
    embed: async (client, lang, color, page, pages, filtrer, user) => {
        return {
            title: user !== null ? client.schema.path().command.administrator.action.user.title[lang.current].replace("<count>", filtrer.length).replace("<user>", user.tag) : client.schema.path().command.administrator.action.all.title[lang.current].replace("<count>", filtrer.length),
            description: pages[page - 1],
            color: color
        };
    },
    component: async (client, lang, message, page, totalPages, boolean) => {

        const component = [{ type: 1, components: [
            { type: 2, emoji: emojiService.toComponent('page_first'), style: 2, custom_id: "min", disabled: page <= 1 },
            { type: 2, emoji: emojiService.toComponent('page_prev'), style: 2, custom_id: "prev", disabled: page <= 1 },
            { type: 2, label: `${page}/${totalPages}`, style: 2, custom_id: "page", disabled: true },
            { type: 2, emoji: emojiService.toComponent('page_next'), style: 2, custom_id: "next", disabled: page >= totalPages },
            { type: 2, emoji: emojiService.toComponent('page_last'), style: 2, custom_id: "max", disabled: page >= totalPages }
        ]}];

        return component;
    },
},
perm: {
    embed: async (client, lang, perms, cmd, message, color) => {

        if (cmd === null) {
            return {
                color: color,
                title: client.schema.path().command.owner.perm.embeds?.title[lang.current],
                image: { url: 'attachment://embed-banner.png' },
                description: `\`\`\`ansi\n[2;34m${client.schema.path().command.owner.perm.embeds.description[lang.current]}[0m\`\`\``,
            };
        }

        const select = ['USER', 'MESSAGE'];

        const cmdList = await Promise.all(select?.map(async (context) => {
            const contexte = await client.build.contextCommand.find(client.user.id, message.guild.id, cmd, context, client.config.token);
            if (contexte) {
                return `   ・ ${client.schema.path().command.owner.applications.components.actionMenu.options[context].label[lang.current]}`;
            }
        }));

        const allowsList = await Promise.all(perms[cmd].bypass?.authorized?.map(async (allow) => { return `   ・ ${client.schema.path().command.administrator.panel.sanction[allow.toUpperCase()][lang.current].replace("<count>", await client.build.countAllow(client, allow.toUpperCase(), message, perms[cmd]))}`; }));

        const settingsDetails = {
            state: client.schema.path().command.administrator.panel.embeds.fields.value.state[lang.current].replace("<state>", perms[cmd].state ? '✅' : '❌') + '\n',
            allow: perms[cmd].bypass ? client.schema.path().command.administrator.panel.embeds.fields.value.allow[lang.current].replace("<allow>", `\n${allowsList.length > 0 ? allowsList.join('\n') : `   ・ ${client.schema.path().command.administrator.panel.count.owner[lang.current]} (${client.schema.path().id[lang.current]}: ${message.guild.ownerId})`}`) + '\n' : '',
            context: perms[cmd].context ? client.schema.path().command.administrator.panel.embeds.fields.value.context[lang.current].replace("<context>", `\n${cmdList.length > 0 ? cmdList.join('\n') : `   ・ ${client.schema.path().none[lang.current]}`}`) + '\n' : '',
        };

        return {
            color: color,
            title: "・" + cmd.charAt(0).toUpperCase() + cmd.slice(1).toLowerCase(),
            image: { url: 'attachment://embed-banner.png' },
            fields: [
                { name: client.schema.path().command.administrator.panel.embeds.fields.name[lang.current], value: `\`\`\`css\n${Object.values(settingsDetails).join('')}\n\`\`\`` },
            ]
        };
    },
    component: async (client, lang, perms, cmd, message, boolean) => {

        if (cmd === null) {
            const component = [{ type: 1, components: [
                { type: 2, emoji: emojiService.toComponent('search_info'), style: 2, custom_id: "research" },
            ]}];

            return component;
        }

        let menus = [];
        let component = [];

        let stateButton = {
            type: 2, style: 2, customID: "state",
            label: perms[cmd].state ? client.schema.path().command.administrator.panel.components.stateButton.label.disable[lang.current] : client.schema.path().command.administrator.panel.components.stateButton.label.enable[lang.current],
            emoji: perms[cmd].state ? emojiService.toComponent('state_enabled') : emojiService.toComponent('state_disabled')
        };
        menus.push(stateButton);

        let permissionButton = {
            type: 2, style: 2, customID: "permission", disabled: perms[cmd]?.permission ? false : true,
            label: client.schema.path().command.administrator.panel.components.permissionButton.label[lang.current],
            emoji: perms[cmd]?.permission?.state ? emojiService.toComponent('permission_enabled') : emojiService.toComponent('permission_disabled')
        };
        menus.push(permissionButton);

        if (perms[cmd]?.bypass?.authorized.includes("independent")) {
            let independentButton = {
                type: 2, style: 2, customID: "independent",
                label: client.schema.path().command.administrator.panel.components.independentButton.label[lang.current],
                emoji: emojiService.toComponent('user_independent')
            };
            menus.push(independentButton);
        };

        if (perms[cmd]?.bypass?.authorized.includes("role")) {
            let independentButton = {
                type: 2, style: 2, customID: "role",
                label: client.schema.path().command.administrator.panel.components.roleButton.label[lang.current],
                emoji: emojiService.toComponent('role_badge')
            };
            menus.push(independentButton);
        };

        let bypassMenu = {
            type: 1, components: [{
                type: 3, customID: "bypass", minValues: 0, maxValues: perms[cmd].bypass.actions.length,
                placeholder: client.schema.path().command.administrator.panel.components.bypassMenu.placeholder[lang.current],
                options: (await Promise.all(perms[cmd].bypass.actions.map(async (b) => ({
                    label: client.schema.path().command.administrator.panel.sanction[b.toUpperCase()][lang.current].replace("<count>", await client.build.countAllow(client, b.toUpperCase(), message, perms[cmd])),
                    value: b,
                    default: perms[cmd].bypass.authorized.includes(b),
                    emoji: perms[cmd].bypass.authorized.includes(b) ? emojiService.toComponent('bypass_active') : emojiService.toComponent('bypass_inactive')
                })))).filter(Boolean)
            }]
        }
        component.push(bypassMenu);

        if (perms[cmd].context) {
            let menucontext = {
                type: 1, components: [{
                    type: 3, customID: "context", minValues: 0, maxValues: 2,
                    placeholder: client.schema.path().command.owner.applications.components.actionMenu.placeholder[lang.current],
                    options: [
                        {
                            label: client.schema.path().command.owner.applications.components.actionMenu.options.USER.label[lang.current],
                            description: client.schema.path().command.owner.applications.components.actionMenu.options.USER.description[lang.current],
                            value: 'USER', default: await client.build.contextCommand.find(client.user.id, message.guild.id, cmd, 'USER', client.config.token)
                        },
                        {
                            label: client.schema.path().command.owner.applications.components.actionMenu.options.MESSAGE.label[lang.current],
                            description: client.schema.path().command.owner.applications.components.actionMenu.options.MESSAGE.description[lang.current],
                            value: 'MESSAGE', default: await client.build.contextCommand.find(client.user.id, message.guild.id, cmd, 'MESSAGE', client.config.token)
                        },
                    ]
                }]
            };
            component.push(menucontext);
        };

        component.push({ type: 1, components: menus });
        component.push({ type: 1, components: [{
            type: 2,
            style: 3,
            customID: 'back',
            emoji: emojiService.toComponent('page_prev')
        }]});

        return component;
    },
    componentIndependent: async (client, lang, perms, cmd, message) => {
        let userOptions = [];
        const validUserIDs = perms[cmd]?.bypass?.independent.filter(userID => userID);
        if (validUserIDs.length > 0) {
            userOptions = validUserIDs.map(userID => {
                const userTag = message.guild.members.cache.get(userID) ? message.guild.members.cache.get(userID).user.tag : client.schema.path().unknown[lang.current]
                return { label: `${userTag} (${client.schema.path().id[lang.current]}: ${userID})`, value: userID, emoji: emojiService.toComponent('user_independent') };
            }).filter(option => option.label && typeof option.value === 'string');
        }

        const rowUser = new ActionRowBuilder().addComponents( new UserSelectMenuBuilder().setCustomId('IndependentUser').setPlaceholder(client.schema.path().command.administrator.panel.components.componentUser.setPlaceholder[lang.current]).setMinValues(0).setMaxValues(Math.max(1, 25 - validUserIDs.length)).setDisabled(validUserIDs.length >= 25));
        const rowUser2 = new ActionRowBuilder().addComponents( new StringSelectMenuBuilder().setCustomId('RemoveIndependentUser').setMinValues(0).setMaxValues(validUserIDs.length < 1 ? 1 : validUserIDs.length).setPlaceholder(validUserIDs.length > 0 ? client.schema.path().command.administrator.panel.components.componentUser.setPlaceholder[lang.current] : client.schema.path().command.administrator.panel.components.componentUser.notUser[lang.current]).addOptions(userOptions.length > 0 ? userOptions : [{ label: client.schema.path().command.administrator.panel.components.componentUser.notUser[lang.current], value: 'none' }]) .setDisabled(validUserIDs.length === 0));
        const rowUser3 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));

        return [rowUser, rowUser2, rowUser3]
    },
    componentRole: async (client, lang, perms, cmd, message) => {
        let roleOptions = [];
        const validRoleIDs = perms[cmd]?.bypass?.role.filter(roleID => roleID);
        if (validRoleIDs.length > 0) {
            roleOptions = validRoleIDs.map(roleID => {
                const roleName = message.guild.roles.cache.get(roleID) ? message.guild.roles.cache.get(roleID).name : client.schema.path().unknown[lang.current]
                return { label: `${roleName} (${client.schema.path().id[lang.current]}: ${roleID})`, value: roleID, emoji: emojiService.toComponent('role_badge') };
            }).filter(option => option.label && typeof option.value === 'string');
        }

        const rowRole = new ActionRowBuilder().addComponents( new RoleSelectMenuBuilder().setCustomId('IndependentRole').setPlaceholder(client.schema.path().command.administrator.panel.components.componentRole.setPlaceholder[lang.current]).setMinValues(0).setMaxValues(Math.max(1, 25 - validRoleIDs.length)).setDisabled(validRoleIDs.length >= 25));
        const rowRole2 = new ActionRowBuilder().addComponents( new StringSelectMenuBuilder().setCustomId('RemoveIndependentRole').setMinValues(0).setMaxValues(validRoleIDs.length < 1 ? 1 : validRoleIDs.length).setPlaceholder(validRoleIDs.length > 0 ? client.schema.path().command.administrator.panel.components.componentRole.setPlaceholder[lang.current] : client.schema.path().command.administrator.panel.components.componentRole.notRole[lang.current]).addOptions(roleOptions.length > 0 ? roleOptions : [{ label: client.schema.path().command.administrator.panel.components.componentRole.notRole[lang.current], value: 'none' }]) .setDisabled(validRoleIDs.length === 0));
        const rowRole3 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));

        return [rowRole, rowRole2, rowRole3]
    },
},
config: {
    embed: async (client, lang, antiraid, message, color) => {

        const allowsList = await Promise.all(antiraid.permissions?.authorized?.map(async (allow) => { return `   ・ ${client.schema.path().command.administrator.panel.sanction[allow.toUpperCase()][lang.current].replace("<count>", await client.build.countAllow(client, allow.toUpperCase(), message, antiraid))}`; }));

        const settingsDetails = {
            allow: client.schema.path().command.owner.config.allow[lang.current].replace("<allow>", `\n${allowsList.length > 0 ? allowsList.join('\n') : `   ・ ${client.schema.path().command.administrator.panel.count.owner[lang.current]} (${client.schema.path().id[lang.current]}: ${message.guild.ownerId})`}`) + '\n',
        };

        return {
            color: color,
            title: client.schema.path().command.owner.config.embed?.title[lang.current],
            image: { url: 'attachment://embed-banner.png' },
            description: `\`\`\`ansi\n[2;34m${client.schema.path().command.owner.config.embed.description[lang.current]}[0m\`\`\``,
            fields: [
                { name: client.schema.path().command.owner.config.embed.fields[lang.current], value: `\`\`\`css\n${Object.values(settingsDetails).join('')}\n\`\`\`` },
            ]
        };
    },
    component: async (client, lang, antiraid, message, boolean) => {

        const data = await client.schema.guild.get(client, message.guild);

        async function checkModules(data) {
            for (let module in data.antiraid) {
                if (data.antiraid.hasOwnProperty(module)) {
                    const moduleState = data.antiraid[module].state;

                    if (moduleState !== true) {
                        return false;
                    }
                }
            }
            return true;
        }

        async function checkLogs(data) {
            for (let module in data.antiraid) {
                if (data.antiraid.hasOwnProperty(module)) {
                    const logState = data.antiraid[module].log ? data.antiraid[module].log.state : false;
                    if (logState !== true) {
                        return false;
                    }
                }
            }
            return true;
        }

        const log = await checkLogs(data);
        const module = await checkModules(data);

        let component = [];

        let bypassMenu = {
            type: 1, components: [{
                type: 3, customID: "bypass", minValues: 0, maxValues: 3,
                placeholder: client.schema.path().command.administrator.panel.components.bypassMenu.placeholder[lang.current],
                options: (await Promise.all(antiraid.permissions.actions.map(async (b) => ({
                    label: client.schema.path().command.administrator.panel.sanction[b.toUpperCase()][lang.current].replace("<count>", await client.build.countAllow(client, b.toUpperCase(), message, antiraid)),
                    value: b,
                    default: antiraid.permissions.authorized.includes(b),
                    emoji: antiraid.permissions.authorized.includes(b) ? emojiService.toComponent('bypass_active') : emojiService.toComponent('bypass_inactive')
                })))).filter(Boolean)
            }]
        }

        component.push(bypassMenu);
        component.push({ type: 1, components: [{
            type: 2, style: module ? 4 : 3, customID: "state",
            label: module ? client.schema.path().command.owner.config.component.module.disable[lang.current] : client.schema.path().command.owner.config.component.module.enable[lang.current],
            emoji: emojiService.toComponent('settings_gear')
        }] });
        component.push({ type: 1, components: [{
            type: 2, style: 1, customID: "log", disabled: log,
            label: client.schema.path().command.owner.config.component.log[lang.current],
            emoji: emojiService.toComponent('config_logs')
        }] });

        return component;
    },
},
warnlist: {
    embed: async (client, message, lang, user, page, itemsPerPage) => {
        const data = await client.schema.guild.get(client, message.guild);
        const { totalEntries, totalPages, warnsInList } = await client.build.warnlist.paginationData(client, message, user, page, itemsPerPage);

        let content = "";
        await Promise.all(warnsInList.map(async (warnData) => {
            try {
                const author = warnData?.author !== undefined ? await client.users.fetch(warnData?.author) : '';

                const warnDetails = {
                    ...(warnData?.id !== undefined ? { id: `${client.schema.path().id[lang.current]}: ${warnData.id}`+"\n" } : {}),
                    ...(warnData?.author !== undefined ? { author: `${client.schema.path().command.administrator.action.details.author[lang.current]}: ${warnData.username || client.schema.path().unknown[lang.current]}#${author.discriminator || "0"} (${client.schema.path().id[lang.current]}: ${warnData?.author})`+"\n" } : {}),
                    ...(warnData?.reason !== undefined ? { reason: `${client.schema.path().command.administrator.action.details.reason[lang.current]}: ${warnData?.reason}`+"\n" } : {}),
                };

                content += `\n\`🕖\`${client.schema.path().command.administrator.action.createdAt[lang.current].replace("<date>", `<t:${Math.floor(new Date(warnData.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(warnData.createdAt).getTime() / 1000)}:T>`)}\n\`\`\`fix\n${Object.values(warnDetails).join('')}\`\`\``;
            } catch (error) {
                console.log(error);
            }
        }));

        if (!content) {
            content = `\`\`\`md\n${client.schema.path().command.moderator.warnlist.none[lang.current]}\n\`\`\``;
        }

        return {
            color: data.color,
            fields: [{
                name: client.schema.path().command.list.embeds.fields.name[lang.current].replace("<wish>", `${client.schema.path().command.list.name.warnlist[lang.current]} ${user.tag}`).replace("<length>", totalEntries.length),
                value: "\n"+content
            }]
        };
    },
    paginationData: async (client, message, user, page, itemsPerPage) => {
        let data = await client.schema.guild.get(client, message.guild);
        const totalEntries = data.warn.filter(entry => entry.target === user.id);
        const totalPages = Math.ceil(totalEntries.length / itemsPerPage);
        const start = (page - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const warnsInList = totalEntries.slice(start, end);

        return { totalEntries, totalPages, warnsInList };
    },
    entry: async (client, message, user) => {
        let data = await client.schema.guild.get(client, message.guild);
        const index = data.warn.findIndex(entry => entry.target === user.id);

        if (index === -1) {
            return false;
        }
        return true;
    },
    create: async (client, message, user, reason) => {
        let data = await client.schema.guild.get(client, message.guild);
        const warnId = await client.build.generateId('WARN')

        data.warn.push({
            id: warnId,
            target: user.id,
            author: message.user.id,
            createdAt: Date.now(),
            reason: reason
        });

        await client.schema.guild.update(client, message.guild, data);
    },
    delete: async (client, message, user, warnId) => {
        let data = await client.schema.guild.get(client, message.guild);
        data.warn.splice(data.warn.findIndex(entry => entry.id === warnId), 1);

        await client.schema.guild.update(client, message.guild, data);
    },
    clear: async (client, message, user) => {
        let count = 0;
        let data = await client.schema.guild.get(client, message.guild);

        data.warn = data.warn.filter(entry => {
            if (entry.target === user.id) {
                count++;
                return false;
            }
            return true;
        });

        await client.schema.guild.update(client, message.guild, data);

        return count;
    },
    component: {
        componentMenu: async (client, lang, page, totalPages, warnsInList, list, totalEntries) => {
            let prevPage = new ButtonBuilder()
                .setCustomId("prev")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_left'))
                .setDisabled(page === 1);

            let addMenu = new ButtonBuilder()
                .setCustomId("addmenu")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('add_create'));

            let removeMenu = new ButtonBuilder()
                .setCustomId("rmvmenu")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('remove_minus'))
                .setDisabled(warnsInList.length === 0);

            let nextPage = new ButtonBuilder()
                .setCustomId("next")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_right'))
                .setDisabled(page === totalPages || totalPages === 0);

            let pageList = new ButtonBuilder()
                .setCustomId("page")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true)
                .setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);

            let reg = new ButtonBuilder()
                .setCustomId("reg")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true)
                .setEmoji(emojiService.resolve('settings_gear'));

            let info = new ButtonBuilder()
                .setCustomId("infomenu")
                .setStyle(ButtonStyle.Primary)
                .setEmoji(emojiService.resolve('search_info'))
                .setDisabled(true);

            let vide = new ButtonBuilder()
                .setCustomId("set")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true)
                .setLabel('‎');

            return [
                new ActionRowBuilder().addComponents(prevPage, addMenu, removeMenu, nextPage),
                new ActionRowBuilder().addComponents(pageList, reg, info, vide)
            ];
        },
        componentInfoMenu: async (client, lang, page, totalPages, warnsInList) => {
            const removeMenu = new StringSelectMenuBuilder()
                .setCustomId('info')
                .setPlaceholder('Select a user')
                .setMinValues(0)
                .setMaxValues(1)
                .addOptions(
                    await Promise.all(warnsInList.map(async entry => {
                        try {
                            const userData = await client.users.fetch(entry.target);
                            const truncatedLabel = userData.tag.length > 50 ? `${userData.tag.substring(0, 47)}...` : userData.tag;

                            return {
                                label: `${truncatedLabel} (ID: ${userData.id})`,
                                value: `${userData.id}`
                            };
                        } catch (error) {
                            return {
                                label: `${userID} (ID: ${userID})`,
                                value: `${userID}`
                            };
                        }
                    }))
                );

            const pageList = new ButtonBuilder()
                .setCustomId("page")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true)
                .setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);

            const returnMenu = new ButtonBuilder()
                .setCustomId("return")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.toComponent('return_back'));

            const prevPage = new ButtonBuilder()
                .setCustomId("previnfo")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_left'))
                .setDisabled(page === 1);

            const nextPage = new ButtonBuilder()
                .setCustomId("nextinfo")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_right'))
                .setDisabled(page === totalPages || totalPages === 0);

            return [
                new ActionRowBuilder().addComponents(removeMenu),
                new ActionRowBuilder().addComponents(pageList, returnMenu, prevPage, nextPage)
            ];
        },
        componentRemoveMenu: async (client, lang, page, totalPages, warnsInList) => {
            const removeMenu = new StringSelectMenuBuilder()
                .setCustomId('rmv')
                .setPlaceholder(client.schema.path().command.moderator.warnlist.components.rmv.removeMenu[lang.current])
                .setMinValues(0)
                .setMaxValues(warnsInList.length)
                .addOptions(
                    await Promise.all(warnsInList.map(async entry => {
                        return {
                            label: `${client.schema.path().id[lang.current]}: ${entry.id})`,
                            value: `${entry.id}`
                        };
                    }))
                );

            const pageList = new ButtonBuilder()
                .setCustomId("page")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true)
                .setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);

            const returnMenu = new ButtonBuilder()
                .setCustomId("return")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.toComponent('return_back'));

            const clear = new ButtonBuilder()
                .setCustomId("clear")
                .setStyle(ButtonStyle.Primary)
                .setEmoji(emojiService.toComponent('delete_trash'));

            const prevPage = new ButtonBuilder()
                .setCustomId("prevrmv")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_left'))
                .setDisabled(page === 1);

            const nextPage = new ButtonBuilder()
                .setCustomId("nextrmv")
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('arrow_right'))
                .setDisabled(page === totalPages || totalPages === 0);

            return [
                new ActionRowBuilder().addComponents(removeMenu),
                new ActionRowBuilder().addComponents(pageList, returnMenu, clear, prevPage, nextPage)
            ];
        },
        componentAddMenu: async (client, lang, page, totalPages, message, boolean) => {

            let toSend = { type: 1, components: [] };
            let inCase = { type: 1, components: [] };
            let menus = [];

            let addMenu = {
                type: 3, customID: "add", minValues: 0, maxValues: 1,
                placeholder: client.schema.path().command.moderator.warnlist.components.add.addMenu[lang.current],
                options: [
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.serverrules[lang.current],
                        value: "serverrules",
                    },
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.inappropriatelanguage[lang.current],
                        value: "inappropriatelanguage",
                    },
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.provocationconflicts[lang.current],
                        value: "provocationconflicts",
                    },
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.abuse[lang.current],
                        value: "abuse",
                    },
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.troll[lang.current],
                        value: "troll",
                    },
                    {
                        label: client.schema.path().command.moderator.warnlist.reasons.personalize[lang.current],
                        value: "custom",
                    }
                ]

            };

            menus.push(addMenu);

            let pageList = {
                type: 2, style: 2, customID: "page", disabled: true,
                label: `${page}/${totalPages === 0 ? '1' : totalPages}`,
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, pageList);

            let returnMenu = {
                type: 2, style: 2, customID: "return",
                emoji: emojiService.toComponent('return_back')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, returnMenu);

            menus = await Promise.all(menus.map(async r => {
                return { type: 1, components: [r] };
            }));

            boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
            return menus;
        }
    }
},
};
