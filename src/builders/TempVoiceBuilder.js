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
tempvoc: {
    setup: async (client, message, lang, tempId) => {
        try {
            let data = await client.schema.guild.get(client, message.guild);

            const category = await message.guild.channels.create({
                name: client.schema.path().command.administrator.tempvoc.setup?.category[lang.current],
                type: 4,
            });

            const channel = await message.guild.channels.create({
                type: 2,
                parent: category.id,
                name: client.schema.path().command.administrator.tempvoc.setup?.channel[lang.current],
            });

            data.temp.push({
                name: '🕙{MemberName}', id: tempId, channel: channel.id, parent: category.id, state: true, limit: false,
                move: false, manage: false, invisible: false, required: [], prohibited: [], author: message.user.id, createdAt: Date.now(),
                style: ["panel", "command"], action: ["panel", "command"], record: []
            });
            await client.schema.guild.update(client, message.guild, data);
        } catch(error) {
            console.log(error);
        };
    },
    create: async (client, message, tempId) => {
        let data = await client.schema.guild.get(client, message.guild);
        data.temp.push({
            name: '🕙{MemberDisplayName}', id: tempId, channel: null, parent: null, state: false, limit: false,
            move: false, manage: false, invisible: false, required: [], prohibited: [], author: message.user.id, createdAt: Date.now(),
            style: ["command"], action: ["panel", "command"], record: []
        });
        await client.schema.guild.update(client, message.guild, data);
    },
    find: async (client, message, tempId) => {
        let data = await client.schema.guild.get(client, message.guild);
        data.temp.push({
            name: '🕙{MemberName}', id: tempId, channel: null, parent: null, state: false, limit: false,
            move: false, manage: false, invisible: false, required: [], prohibited: [], author: message.user.id, createdAt: Date.now(),
            style: ["command"], action: ["panel", "command"], record: []
        });
        await client.schema.guild.update(client, message.guild, data);
    },
    delete: async (client, message, tempId) => {
        let data = await client.schema.guild.get(client, message.guild);
        const index = data.temp.find(entry => entry.id === tempId);
        data.temp.splice(index, 1);
        await client.schema.guild.update(client, message.guild, data);
    },
    embed: async (client, lang, value, message, color) => {

        if (value === null) {
            return {
                color: color,
                title: "・"+client.schema.path().command.administrator.tempvoc.embeds?.title[lang.current],
                image: { url: 'attachment://embed-banner.png' },
                description: `\`\`\`ansi\n[2;34m${client.schema.path().command.administrator.tempvoc.embeds.description[lang.current]}[0m\`\`\``,
            };
        };

        const json = client.schema.path().command.administrator.tempvoc.embeds?.fields?.value;
        const data = await client.schema.guild.get(client, message.guild);
        const index = data.temp.find(entry => entry.id === value);

        const channel = message.guild.channels.cache.get(index?.channel);
        const parent = message.guild.channels.cache.get(index?.parent);
        const styleList = await Promise.all(index.style?.map(async (style) => {
            return `   ・ ${client.schema.path().command.administrator.tempvoc.style[style][lang.current]}`;
        }));

        const tempDetails = {
            state: `${json.state[lang.current]}: ${index.state ? '✅' : '❌'}\n`,
            parent: `${json.parent[lang.current]}: ${index.parent && index.parent !== null ? `${parent ? parent.name : client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${index.parent})` : '❌'}\n`,
            channel: `${json.channel[lang.current]}: ${index.channel && index.channel !== null ? `${channel ? channel.name : client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${index.channel})` : '❌'}\n`,
            name: `${json.name[lang.current]}: ${index.name}\n`,
            limit: `${json.limit[lang.current]}: ${index.limit > 0 ? index.limit : '∞'} ${json.member[lang.current]}\n`,
            prohibited: `${json.prohibited[lang.current]}: ${index.prohibited.length > 0 ? index.prohibited.length : '0'} ${json.role[lang.current]}\n`,
            required: `${json.required[lang.current]}: ${index.required.length > 0 ? index.required.length : '0'} ${json.role[lang.current]}\n`,
            move: `${json.move[lang.current]}: ${index.move ? '✅' : '❌'}\n`,
            manage: `${json.manage[lang.current]}: ${index.manage ? '✅' : '❌'}\n`,
            invisible: `${json.invisible[lang.current]}: ${index.invisible ? '✅' : '❌'}\n`,
            style: `${json.style[lang.current]}:\n${styleList.join('\n')}\n`,
        };

        return {
            color: color,
            image: { url: 'attachment://embed-banner.png' },
            fields: [
                { name: "・"+value, value: `\`\`\`css\n${Object.values(tempDetails).join('')}\n\`\`\`` },
            ]
        };
    },
    component: async (client, lang, value, message, boolean) => {

        const json = client.schema.path().command.administrator.tempvoc.components;
        const data = await client.schema.guild.get(client, message.guild);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];
        let component = [];

        if (value === null) {
            let idMenu = {
                type: 1, components: [{
                    type: 3, customID: "iDmenu", minValues: 0, maxValues: 1,
                    placeholder: json.placeholder[lang.current],
                    options: (await Promise.all(data.temp.map(async (temp) => ({
                        label: temp.id,
                        value: temp.id,
                        emoji: emojiService.toComponent('voice_channel')
                    })))).filter(Boolean)
                }]
            };
            if (20 >= data.temp.length) {
                idMenu.components[0].options.push({
                    label: json.add[lang.current],
                    value: "add",
                    emoji: emojiService.toComponent('add_create')
                });
                idMenu.components[0].options.push({
                    label: json.setup[lang.current],
                    value: "setup",
                    emoji: emojiService.toComponent('load_setup')
                });
            }
            component.push(idMenu);
            return component;
        };

        const index = data.temp.find(entry => entry.id === value);

        let idMenu = {
            type: 3, customID: "iDmenu", minValues: 1, maxValues: 1,
            placeholder: json.placeholder[lang.current],
            options: (await Promise.all(data.temp.map(async (temp) => ({
                label: temp.id,
                value: temp.id,
                default: temp.id === value,
                emoji: emojiService.toComponent('voice_channel')
            })))).filter(Boolean)
        };
        if (20 >= data.temp.length) {
            idMenu.options.push({
                label: json.add[lang.current],
                value: "add",
                emoji: emojiService.toComponent('add_create')
            });
            idMenu.options.push({
                label: json.setup[lang.current],
                value: "setup",
                emoji: emojiService.toComponent('load_setup')
            });
        }
        menus.push(idMenu);

        let selectMenu = {
            type: 3, customID: "actionMenu", minValues: 0, maxValues: 1,
            placeholder: json.selectMenu[lang.current],
            options: [
                { label: json.move[lang.current], value: 'move', },
                { label: json.permissions[lang.current], value: 'permissions', },
                { label: json.invisible[lang.current], value: 'invisible', },
                { label: json.delete[lang.current], value: 'delete', },
            ]
        };
        menus.push(selectMenu);

        let styleMenu = {
            type: 3, customID: "styleMenu", minValues: 1, maxValues: 2,
            placeholder: json.selectMenu[lang.current],
            options: (await Promise.all(index.action.map(async (style) => ({
                label: client.schema.path().command.administrator.tempvoc.style[style][lang.current],
                value: style,
                default: index.style.includes(style),
            })))).filter(Boolean)
        };
        menus.push(styleMenu);

        let channelMenu = {
            type: 8, customID: "channelMenu", minValues: 0, maxValues: 1,
            placeholder: json.channelMenu[lang.current],
            channel_types: [2],
        };
        menus.push(channelMenu);

        let stateButton = {
            type: 2, style: 2, customID: "state",
            label: index.state ? client.schema.path().command.administrator.panel.components.stateButton.label.disable[lang.current] : client.schema.path().command.administrator.panel.components.stateButton.label.enable[lang.current],
            emoji: index.state ? emojiService.toComponent('state_enabled') : emojiService.toComponent('state_disabled')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, stateButton);

        let nameButton = {
            type: 2, style: 2, customID: "name",
            label: client.schema.path().command.administrator.tempvoc.embeds?.fields?.value.name[lang.current],
            emoji: emojiService.toComponent('rename_tag')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, nameButton);

        let limitButton = {
            type: 2, style: 2, customID: "limit",
            label: client.schema.path().command.administrator.tempvoc.embeds?.fields?.value.limit[lang.current],
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, limitButton);

        let prohibitedButton = {
            type: 2, style: 2, customID: "prohibited",
            label: client.schema.path().command.administrator.tempvoc.embeds?.fields?.value.prohibited[lang.current],
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, prohibitedButton);

        let requiredButton = {
            type: 2, style: 2, customID: "required",
            label: client.schema.path().command.administrator.tempvoc.embeds?.fields?.value.required[lang.current],
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, requiredButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    componentRequired: async (client, lang, value, message, boolean) => {
        const data = await client.schema.guild.get(client, message.guild);
        const index = data.temp.find(entry => entry.id === value);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let addMenu = {
            type: 6, customID: "addrequired", minValues: 0, maxValues: Math.max(1, 25 - index.required.length),
            placeholder: client.schema.path().command.administrator.tempvoc.require.placeholder[lang.current], disabled: index.required.length >= 25,
        };
        menus.push(addMenu);

        let removeMenu = {
            type: 3, customID: "removerequired", minValues: 0, maxValues: index.required.length < 1 ? 1 : index.required.length, disabled: index.required.length < 1,
            placeholder: index.required.length < 1 ? client.schema.path().command.administrator.tempvoc.require.notRole[lang.current] : client.schema.path().command.administrator.tempvoc.require.placeholder[lang.current],
            options: (await Promise.all(index.required.map(async (roleID) => ({
                label: message.guild.roles.cache.get(roleID) ? `${message.guild.roles.cache.get(roleID).name} (${client.schema.path().id[lang.current]}: ${roleID})` : client.schema.path().unknown[lang.current],
                value: roleID,
                emoji: emojiService.toComponent('role_badge')
            })))).filter(Boolean)
        };
        if (index.required.length < 1) removeMenu.options.push({ label: client.schema.path().none[lang.current], value: "none" });
        menus.push(removeMenu);

        let returnButton = {
            type: 2, style: 2, customID: "return",
            emoji: emojiService.toComponent('return_back')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, returnButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    componentProhibited: async (client, lang, value, message, boolean) => {
        const data = await client.schema.guild.get(client, message.guild);
        const index = data.temp.find(entry => entry.id === value);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let addMenu = {
            type: 6, customID: "addprohibited", minValues: 0, maxValues: Math.max(1, 25 - index.prohibited.length),
            placeholder: client.schema.path().command.administrator.tempvoc.prohibited.placeholder[lang.current], disabled: index.prohibited.length >= 25,
        };
        menus.push(addMenu);

        let removeMenu = {
            type: 3, customID: "removeprohibited", minValues: 0, maxValues: index.prohibited.length < 1 ? 1 : index.prohibited.length, disabled: index.prohibited.length < 1,
            placeholder: index.prohibited.length < 1 ? client.schema.path().command.administrator.tempvoc.prohibited.notRole[lang.current] : client.schema.path().command.administrator.tempvoc.prohibited.placeholder[lang.current],
            options: (await Promise.all(index.prohibited.map(async (roleID) => ({
                label: message.guild.roles.cache.get(roleID) ? `${message.guild.roles.cache.get(roleID).name} (${client.schema.path().id[lang.current]}: ${roleID})` : client.schema.path().unknown[lang.current],
                value: roleID,
                emoji: emojiService.toComponent('role_badge')
            })))).filter(Boolean)
        };
        if (index.prohibited.length < 1) removeMenu.options.push({ label: client.schema.path().none[lang.current], value: "none" });
        menus.push(removeMenu);

        let returnButton = {
            type: 2, style: 2, customID: "return",
            emoji: emojiService.toComponent('return_back')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, returnButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    temporary: {
        embed: async (client, lang, channelId, guild, color) => {

            const json = client.schema.path().command.administrator.tempvoc.temporary.embeds?.fields?.value;
            const data = await client.schema.guild.get(client, guild);
            const index = data?.temp.find(index => index?.record?.find(record => record?.channel === channelId));
            const entry = index.record.find(entry => entry?.channel === channelId);
            const author = guild.members.cache.get(entry.author);

            const tempDetails = {
                creator: `${json.creator[lang.current]}: ${author !== null ? author.user.tag+"#"+author.user.discriminator : client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${entry.author})\n`,
            };

            return {
                color: color,
                image: { url: 'attachment://embed-banner.png' },
                fields: [
                    { name: "", value: `\`\`\`ansi\n[2;34m${client.schema.path().command.administrator.tempvoc.temporary.embeds.description[lang.current]}[0m\`\`\` \n\`\`\`css\n${Object.values(tempDetails).join('')}\n\`\`\`` },
                ]
            };
        },
        component: async (client, lang) => {

            let menus = [];

            const json = client.schema.path().command.administrator.tempvoc.temporary.components;

            let channelMenu = {
                type: 3, customID: "Menu_Channel", minValues: 0, maxValues: 1,
                placeholder: json.MenuChannel.placeholder[lang.current],
                options: [
                    { label: json.MenuChannel.lock[lang.current], value: 'block', },
                    { label: json.MenuChannel.unlock[lang.current], value: 'unblock', },
                    { label: json.MenuChannel.private[lang.current], value: 'private', },
                    { label: json.MenuChannel.public[lang.current], value: 'public', },
                    { label: json.MenuChannel.rename[lang.current], value: 'rename', },
                    { label: json.MenuChannel.delete[lang.current], value: 'delete', },
                ]
            };
            menus.push(channelMenu);

            let userMenu = {
                type: 3, customID: "Menu_User", minValues: 0, maxValues: 1,
                placeholder: json.MenuUser.placeholder[lang.current],
                options: [
                    { label: json.MenuUser.claim[lang.current], value: 'claim', },
                    { label: json.MenuUser.transfer[lang.current], value: 'transfer', },
                    { label: json.MenuUser.disconnect[lang.current], value: 'disconnect', },
                    { label: json.MenuUser.limit[lang.current], value: 'limit', },
                    { label: json.MenuUser.add[lang.current], value: 'add', },
                    { label: json.MenuUser.remove[lang.current], value: 'remove', },
                ]
            };
            menus.push(userMenu);

            return menus = await Promise.all(menus.map(async r => {
                return { type: 1, components: [r] };
            }));
        },
        componentUser: async (client, lang, CustomId) => {
            const rowUser = new ActionRowBuilder().addComponents( new UserSelectMenuBuilder().setCustomId(`UserManager_${CustomId}`).setPlaceholder(client.schema.path().command.administrator.tempvoc.temporary.components.UserMenu.placeholder[lang.current]).setMinValues(0).setMaxValues(1));
            const rowUser3 = new ActionRowBuilder().addComponents( new ButtonBuilder().setCustomId('User_Return').setStyle(2).setEmoji(emojiService.toComponent('return_back')));

            return [rowUser, rowUser3]
        },
        execute: async (client, context, lang, color, prefix, args, cmd) => {
            const { user, guild, channel, author } = context;

            const data = await client.schema.guild.get(client, guild);

            const editMessage = async (text) => {
                await context.reply({ embeds: [{ description: text, color: color }], ephemeral: true });
                if (!context.author) {
                    await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
                }
            }

            if (cmd?.dev) {
                editMessage(`\`❌\` **${client.schema.path().dev[lang.current]}**`);
                return;
            };

            const permissions = cmd?.permission.filter(permission => !channel.permissionsFor(guild.members.me).has(permission))

            if (permissions?.length > 0) {
                const permission = await Promise.all(permissions.map(async (permission) => client.schema.path().permission.list[permission][lang.current]));
                editMessage(`\`❌\` **${client.schema.path().permission.bot[lang.current].replace("<permissions>", permission.join(', '))}**`);
                return;
            };

            const memberChannel = await client.build.tempvoc.temporary.channel(client, context, context.member);

            if (!memberChannel) {
                editMessage(`\`❌\` **[\`${context.member.user.tag}\`](<https://discordapp.com/users/${context.member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.channel[lang.current]}**`);
                return;
            };

            const index = data?.temp.find(index => index?.record?.find(record => record?.channel === context.member?.voice?.channel?.id));
            const entry = index?.record?.find(entry => entry?.channel === context.member?.voice?.channel?.id);
            const ownerChannel = entry?.author === context.member?.user?.id;

            if (cmd?.owner && !ownerChannel) {
                editMessage(`\`❌\` **[\`${context.member.user.tag}\`](<https://discordapp.com/users/${context.member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.owner[lang.current]}**`);
                return;
            }

            try {
                await cmd.execute(client, context, lang, color, prefix, args);
            } catch (error) {
                await client.error.command(client, context, lang === undefined ? "FR" : lang, cmd, color, error);
            }
        },
        channel: async (client, context, member) => {
            const data = await client.schema.guild.get(client, context.guild);
            const index = data?.temp?.find(index => index?.record?.find(record => record?.channel === member?.voice?.channel?.id));
            const entry = index?.record?.find(entry => entry?.channel === member?.voice?.channel?.id);

            if (index && entry) {
                return true;
            };

            return false;
        },
        check: async (client, context) => {
            const data = await client.schema.guild.get(client, context.guild);
            const index = data?.temp?.find(index => index?.record?.find(record => record?.channel === context?.channel?.id));

            if (index) {
                return index;
            };
            return null;
        },
    }
},
};
