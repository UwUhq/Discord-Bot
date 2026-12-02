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
const Canvas = require('@napi-rs/canvas');
const { createCanvas, loadImage } = Canvas;
const { ChartJSNodeCanvas } = require('chartjs-node-canvas');

module.exports = {
image: {
    create: async (client, lang, message, imageId) => {
        let data = await client.schema.guild.get(client, message.guild);
        data.image.push({
            id: imageId,
            font: null,
            avatar: {
                borderColor: '#FFFFFF',
                borderWidth: 5,
                borderState: false,
                state: false,
                x: 387,
                y: 125,
                width: 250,
                height: 250,
                rounded: false,
                rotation: 0
            },
            text: {
                state: false,
                color: "white",
                px: 30,
                x: 387,
                y: 125,
                width: 250,
                height: 250,
                content: client.schema.path().command.administrator.image.font.content[lang.current],
                rotation: 0
            },
            icon: {
                borderColor: '#FFFFFF',
                borderWidth: 5,
                borderState: false,
                state: false,
                x: 387,
                y: 125,
                width: 250,
                height: 250,
                rounded: false,
                rotation: 0
            }
        });
        await client.schema.guild.update(client, message.guild, data);
    },
    delete: async (client, message, imageId) => {
        let data = await client.schema.guild.get(client, message.guild);
        const index = data.image.find(entry => entry.id === imageId);
        data.image.splice(index, 1);
        await client.schema.guild.update(client, message.guild, data);
    },
    image: async (client, lang, value, message, color) => {
        if (value === null) {
            return client.path.resolve(appRoot.path, 'assets/images/background.png');
        };

        const data = await client.schema.guild.get(client, message.guild);
        const index = data.image.find(index => index.id === value);

        let canvas = Canvas.createCanvas(1024, 500);
        let ctx = canvas.getContext("2d");

        let backgroundURL = index.font !== null ? index.font : await Canvas.loadImage(client.path.resolve(appRoot.path, 'assets/images/background.png'));
        let background = await Canvas.loadImage(backgroundURL);
        ctx.drawImage(background, 0, 0, 1024, 500);

        if (index.text.state) {
            let { x, y, width, height, content, color, px } = index.text;

            ctx.font = `bold ${px}px Arial`;
            ctx.fillStyle = color;
            ctx.textAlign = "center";

            const text = await client.build.variable(client, content, message);
            const lines = text.split("\n");
            const lineHeight = px + 10;

            lines.forEach((line, i) => {
                ctx.fillText(line, x + width / 2, y + height + 40 + i * lineHeight);
            });
        }

        if (index.avatar.state) {
            let avatarURL = message.user.displayAvatarURL({ format: "png", size: 1024 });
            let avatar = await Canvas.loadImage(avatarURL);

            let { x, y, width, height, rounded, rotation, borderColor, borderWidth, borderState } = index.avatar;

            ctx.save();

            if (rotation !== 0) {
                ctx.translate(x + width / 2, y + height / 2);
                ctx.rotate(rotation * Math.PI / 180);
                ctx.translate(-x - width / 2, -y - height / 2);
            }

            if (rounded) {

                if (borderState) {
                    ctx.beginPath();
                    ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                    ctx.lineWidth = borderWidth;
                    ctx.strokeStyle = borderColor;
                    ctx.stroke();
                    ctx.closePath();
                }

                ctx.beginPath();
                ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                ctx.closePath();
                ctx.clip();
            } else if (borderState) {

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.lineWidth = borderWidth;
                ctx.strokeStyle = borderColor;
                ctx.stroke();
                ctx.closePath();

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.closePath();
                ctx.clip();
            }

            ctx.drawImage(avatar, x, y, width, height);
            ctx.restore();
        }

        if (index.icon.state) {
            let iconURL = message.guild.iconURL({ format: "png", size: 1024 });
            let icon = await Canvas.loadImage(iconURL);

            let { x, y, width, height, rounded, rotation, borderColor, borderWidth, borderState } = index.icon;

            ctx.save();

            if (rotation !== 0) {
                ctx.translate(x + width / 2, y + height / 2);
                ctx.rotate(rotation * Math.PI / 180);
                ctx.translate(-x - width / 2, -y - height / 2);
            }

            if (rounded) {

                if (borderState) {
                    ctx.beginPath();
                    ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                    ctx.lineWidth = borderWidth;
                    ctx.strokeStyle = borderColor;
                    ctx.stroke();
                    ctx.closePath();
                }

                ctx.beginPath();
                ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                ctx.closePath();
                ctx.clip();
            } else if (borderState) {

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.lineWidth = borderWidth;
                ctx.strokeStyle = borderColor;
                ctx.stroke();
                ctx.closePath();

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.closePath();
                ctx.clip();
            }

            ctx.drawImage(icon, x, y, width, height);
            ctx.restore();
        }

        let buffer = canvas.toBuffer("image/png");

        let attachment = new AttachmentBuilder(buffer, { name: "image.png" });

        return attachment;
    },
    embed: async (client, lang, value, message, color) => {

        if (value === null) {
            return {
                color: color,
                image: { url: 'attachment://background.png' },
            };
        };

        return {
            color: color,
            image: { url: 'attachment://image.png' },
        };
    },
    component: async (client, lang, value, message, boolean) => {

        const json = client.schema.path().command.administrator.image.components;
        const data = await client.schema.guild.get(client, message.guild);

        let menus1 = [];
        let menus2 = [];
        let menus3 = [];
        let component = [];

        if (value === null) {
            let idMenu = {
                type: 1, components: [{
                    type: 3, customID: "iDmenu", minValues: 0, maxValues: 1,
                    placeholder: json.iDmenu.placeholder[lang.current],
                    options: (await Promise.all(data.image?.map(async (image) => ({
                        label: image.id,
                        value: image.id,
                        emoji: emojiService.toComponent('image_picture')
                    })))).filter(Boolean)
                }]
            };
            if (20 >= data.image.length) {
                idMenu.components[0].options.push({
                    label: json.iDmenu.create[lang.current],
                    value: "create",
                    emoji: emojiService.toComponent('add_create')
                });
            };
            component.push(idMenu);
            return component;
        };

        const index = data.image.find(index => index.id === value);
        const baseSize = 250;
        const scaleWidth = index.avatar.width / baseSize;

        let idMenu = {
            type: 3, customID: "iDmenu", minValues: 1, maxValues: 1,
            placeholder: json.iDmenu.placeholder[lang.current],
            options: (await Promise.all(data.image?.map(async (image) => ({
                label: image.id,
                value: image.id,
                default: image.id === value,
                emoji: emojiService.toComponent('image_picture')
            })))).filter(Boolean)
        };
        if (20 >= data.image.length) {
            idMenu.options.push({
                label: json.iDmenu.create[lang.current],
                value: "create",
                emoji: emojiService.toComponent('add_create')
            });
        };
        menus1.push(idMenu);

        let Editmenu = {
            type: 3, customID: "Statemenu", minValues: 0, maxValues: 3,
            placeholder: json.Editmenu.placeholder[lang.current],
            options: [
                {
                    label: json.Editmenu.avatar.label[lang.current],
                    description: json.Editmenu.avatar.description[lang.current],
                    value: 'avatar', default: index.avatar.state
                },
                {
                    label: json.Editmenu.icon.label[lang.current],
                    description: json.Editmenu.icon.description[lang.current],
                    value: 'icon', default: index.icon.state
                },
                {
                    label: json.Editmenu.text.label[lang.current],
                    description: json.Editmenu.text.description[lang.current],
                    value: 'text', default: index.text.state
                }
            ]
        };
        menus2.push(Editmenu);

        let editButton = { type: 2, style: 2, customID: "edit", emoji: emojiService.toComponent('edit_pencil'), label: json.edit.label[lang.current], };
        menus3.push(editButton);

        let fontButton = { type: 2, style: 2, customID: "font", emoji: emojiService.toComponent('logs_enabled'), label: json.font.label[lang.current], };
        menus3.push(fontButton);

        let deleteButton = { type: 2, style: 4, customID: "delete", emoji: emojiService.toComponent('delete_trash') };
        menus3.push(deleteButton);

        return [
            { type: 1, components: menus1 },
            { type: 1, components: menus2 },
            { type: 1, components: menus3 },
        ];
    },
    componentEdit: async (client, lang, value, message, select, boolean) => {

        const json = client.schema.path().command.administrator.image.components;
        const data = await client.schema.guild.get(client, message.guild);

        let menus1 = [];
        let menus2 = [];
        let menus3 = [];
        let menus4 = [];
        let menus5 = [];

        const index = data.image.find(index => index.id === value);
        const baseSize = 250;
        const scaleWidth = index[select]?.width / baseSize;

        let idMenu = {
            type: 3, customID: "Editmenu", minValues: 1, maxValues: 1,
            placeholder: json.Editmenu.placeholder[lang.current],
            options: [
                { label: json.Editmenu.avatar.label[lang.current], value: 'avatar', default: select === 'avatar', description: json.Editmenu.avatar.description[lang.current] },
                { label: json.Editmenu.icon.label[lang.current], value: 'icon', default: select === 'icon', description: json.Editmenu.icon.description[lang.current] },
                { label: json.Editmenu.text.label[lang.current], value: 'text', default: select === 'text', description: json.Editmenu.text.description[lang.current] }
            ]
        };
        menus1.push(idMenu);

        let wideButton = { type: 2, style: 2, customID: "wide", emoji: emojiService.toComponent('add_create'), disabled: index[select]?.width >= 500 || select === null };
        menus2.push(wideButton);
        let zoomButton = { type: 2, style: 2, customID: "zoom", label: select === 'text' ? `px${String(index?.text?.px).slice(0, 2)}` : `x${scaleWidth || 0}`, disabled: true };
        menus2.push(zoomButton);
        let smallButton = { type: 2, style: 2, customID: "small", emoji: emojiService.toComponent('remove_minus'), disabled: index[select]?.width <= 25 || select === null };
        menus2.push(smallButton);

        if (select === "text") {
            let colorButton = { type: 2, style: 1, customID: "color", emoji: emojiService.toComponent('color_palette'), disabled: true };
            menus2.push(colorButton);
        };

        let videButton = { type: 2, style: 2, customID: "vide", label: "‎", disabled: true };
        menus3.push(videButton);
        let highButton = { type: 2, style: 3, customID: "high", emoji: emojiService.toComponent('move_up'), disabled: index[select]?.y <= 0 || select === null };
        menus3.push(highButton);
        let vide4Button = { type: 2, style: 2, customID: "vide4", label: "‎", disabled: true };
        menus3.push(vide4Button);

        if (select !== "text") {
            let borderButton = { type: 2, style: index[select]?.borderState ? 3 : 2, customID: "border", emoji: emojiService.toComponent('border_frame'), disabled: select === null };
            menus3.push(borderButton);
        };

        if (select === "text") {
            let varButton = { type: 2, style: 2, customID: "variable", emoji: emojiService.toComponent('variable_brackets'), disabled: select === null };
            menus3.push(varButton);
        };

        let heightButton = { type: 2, style: 3, customID: "left", emoji: emojiService.toComponent('move_left'), disabled: index[select]?.x <= -13 || select === null };
        menus4.push(heightButton);
        let vide5Button = { type: 2, style: 2, customID: "vide6", label: "‎", disabled: true };
        menus4.push(vide5Button);
        let rightButton = { type: 2, style: 3, customID: "right", emoji: emojiService.toComponent('move_right'), disabled: index[select]?.x >= 787 || select === null };
        menus4.push(rightButton);
        let roundedButton = { type: 2, style: index[select]?.rounded ? 3 : 2, customID: select === "text" ? "text" : "rounded", emoji: select === "text" ? emojiService.toComponent('text_edit') : emojiService.toComponent('shape_rounded'), disabled: select === null };
        menus4.push(roundedButton);

        let vide2Button = { type: 2, style: 2, customID: "vide2", label: "‎", disabled: true };
        menus5.push(vide2Button);
        let downButton = { type: 2, style: 3, customID: "down", emoji: emojiService.toComponent('move_down'), disabled: index[select]?.y >= 250 || select === null };
        menus5.push(downButton);
        let vide3Button = { type: 2, style: 2, customID: "vide3", label: "‎", disabled: true };
        menus5.push(vide3Button);
        let deleteButton = { type: 2, style: 2, customID: "return", emoji: emojiService.toComponent('return_back') };
        menus5.push(deleteButton);

        return [
            { type: 1, components: menus1 },
            { type: 1, components: menus2 },
            { type: 1, components: menus3 },
            { type: 1, components: menus4 },
            { type: 1, components: menus5 }
        ];
    }
},
embed: {
    create: async (client, lang, message, embedId) => {
        let data = await client.schema.guild.get(client, message.guild);
        data.embed.push({ id: embedId, content: {
            title: "・"+client.schema.path().command.administrator.embed.embed?.title[lang.current],
            description: client.schema.path().command.administrator.embed.embed.description[lang.current],
        }});
        await client.schema.guild.update(client, message.guild, data);
    },
    delete: async (client, message, embedId) => {
        let data = await client.schema.guild.get(client, message.guild);
        const index = data.embed.find(entry => entry.id === embedId);
        data.embed.splice(index, 1);
        await client.schema.guild.update(client, message.guild, data);
    },
    send: async (client, message, embedId) => {
        const data = await client.schema.guild.get(client, message.guild);
        const index = data.embed.find(entry => entry.id === embedId);

        return index?.content;
    },
    embed: async (client, lang, value, message, color) => {

        if (value === null) {
            return {
                color: color,
                title: "・"+client.schema.path().command.administrator.embed.embeds?.title[lang.current],
                image: { url: 'attachment://embed-banner.png' },
                description: `\`\`\`ansi\n[2;34m${client.schema.path().command.administrator.embed.embeds.description[lang.current]}[0m\`\`\``,
            };
        };

        const json = client.schema.path().command.administrator.embed.embeds?.fields?.value;
        const embeds = client.schema.path().command.administrator.embed;
        const data = await client.schema.guild.get(client, message.guild);
        const embed = data.embed.find(entry => entry.id === value);

        const emedsDetails = {
            title: `${json.title[lang.current]}: ${embed?.content?.title ? embed?.content?.title?.length : '0'} ${embeds.character[lang.current]}\n`,
            description: `${json.description[lang.current]}: ${embed?.content?.description ? embed?.content?.description?.length : '0'} ${embeds.character[lang.current]}\n`,
            color: `${json.color[lang.current]}: ${embed?.content?.color}\n`,
            image: `${json.image[lang.current]}: ${embed?.content?.image?.url ? '✅' : '❌'}\n`,
            link: `${json.link[lang.current]}: ${embed?.content?.url ? '✅' : '❌'}\n`,
            thumbnail: `${json.thumbnail[lang.current]}: ${embed?.content?.thumbnail?.url ? '✅' : '❌'}\n`,
            field: `${json.field[lang.current]}:\n`,
            names: `   ・ ${embed?.content?.fields ? embed?.content?.fields?.length : '0'} ${json.names[lang.current]}\n`,
            fields: `   ・ ${embed?.content?.fields ? embed?.content?.fields?.length : '0'} ${json.fields[lang.current]}\n`,
            author: `${json.author[lang.current]}:\n`,
            author_name: `   ・ ${embed?.content?.author?.name ? '✅' : '❌'} ${json.name[lang.current]}\n`,
            author_url: `   ・ ${embed?.content?.author?.icon_url ? '✅' : '❌'} ${json.url[lang.current]}\n`,
            footer: `${json.footer[lang.current]}:\n`,
            footer_text: `   ・ ${embed?.content?.footer?.text ? '✅' : '❌'} ${json.text[lang.current]}\n`,
            footer_icon: `   ・ ${embed?.content?.footer?.icon_url ? '✅' : '❌'} ${json.icon[lang.current]}\n`,
            timestamp: `${json.timestamp[lang.current]}: ${embed?.content?.timestamp ? '✅' : '❌'}\n`,
        };

        return {
            color: color, image: { url: 'attachment://embed-banner.png' },
            fields: [{
                name: `・${client.schema.path().command.administrator.embed.embeds?.title[lang.current]}`,
                value: `\`\`\`css\n${Object.values(emedsDetails).join('')}\n\`\`\``
            }]
        };
    },
    component: async (client, lang, value, message, exemple, boolean) => {

        const json = client.schema.path().command.administrator.embed.components;
        const data = await client.schema.guild.get(client, message.guild);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];
        let component = [];

        if (value === null) {
            let idMenu = {
                type: 1, components: [{
                    type: 3, customID: "iDmenu", minValues: 0, maxValues: 1,
                    placeholder: json.iDmenu.placeholder[lang.current],
                    options: (await Promise.all(data.embed?.map(async (embed) => ({
                        label: embed.id,
                        value: embed.id,
                        emoji: emojiService.toComponent('embed_card')
                    })))).filter(Boolean)
                }]
            };
            if (20 >= data.embed.length) {
                idMenu.components[0].options.push({
                    label: json.iDmenu.create[lang.current],
                    value: "create",
                    emoji: emojiService.toComponent('add_create')
                });
            };
            component.push(idMenu);
            return component;
        };

        const index = data.embed.find(index => index.id === value);

        let idMenu = {
            type: 3, customID: "iDmenu", minValues: 1, maxValues: 1,
            placeholder: json.iDmenu.placeholder[lang.current],
            options: (await Promise.all(data.embed?.map(async (embed) => ({
                label: embed.id,
                value: embed.id,
                default: embed.id === value,
                emoji: emojiService.toComponent('embed_card')
            })))).filter(Boolean)
        };
        if (20 >= data.embed.length) {
            idMenu.options.push({
                label: json.iDmenu.create[lang.current],
                value: "create",
                emoji: emojiService.toComponent('add_create')
            });
        };
        menus.push(idMenu);

        let editMenu = {
            type: 3,
            customId: "editMenu",
            placeholder: json.editMenu.placeholder[lang.current],
            minValues: 1,
            maxValues: 1,
            options: [
                { label: json.editMenu.title[lang.current], value: 'title', },
                { label: json.editMenu.description[lang.current], value: 'description', },
                { label: json.editMenu.author_icon[lang.current], value: 'author_icon', },
                { label: json.editMenu.author_name[lang.current], value: 'author_name', },
                { label: json.editMenu.footer_text[lang.current], value: 'footer_text', },
                { label: json.editMenu.footer_icon[lang.current], value: 'footer_icon', },
                { label: json.editMenu.thumbnail[lang.current], value: 'thumbnail', },
                { label: json.editMenu.timestamp[lang.current], value: 'timestamp', },
                { label: json.editMenu.image[lang.current], value: 'image', },
                { label: json.editMenu.color[lang.current], value: 'color', },
            ]
        };
        menus.push(editMenu);

        let exempleButton = {
            type: 2,
            style: exemple !== null ? 3 : 2,
            label: json.example.label[lang.current],
            customID: "exemple",
            emoji: emojiService.toComponent('example_preview')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, exempleButton);

        let copyButton = {
            type: 2,
            style: 2,
            label: json.copy[lang.current],
            customID: "copy",
            emoji: emojiService.toComponent('copy_duplicate')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, copyButton);

        let sendButton = {
            type: 2,
            style: 2,
            label: json.send[lang.current],
            customID: "send",
            emoji: emojiService.toComponent('send_paperplane')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, sendButton);

        let deleteButton = {
            type: 2,
            style: 4,
            customID: "delete",
            emoji: emojiService.toComponent('delete_trash')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, deleteButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    }
},
join: {
    image: async (client, member) => {
        const data = await client.schema.guild.get(client, member.guild);
        const index = data.join.message.image;

        let canvas = Canvas.createCanvas(1024, 500);
        let ctx = canvas.getContext("2d");

        let backgroundURL = index.font !== null ? index.font : await Canvas.loadImage(client.path.resolve(appRoot.path, 'assets/images/background.png'));
        let background = await Canvas.loadImage(backgroundURL);
        ctx.drawImage(background, 0, 0, 1024, 500);

        if (index.text.state) {
            let { x, y, width, height, content, color, px } = index.text;

            ctx.font = `bold ${px}px Arial`;
            ctx.fillStyle = color;
            ctx.textAlign = "center";

            const text = await client.build.variable(client, content, member);
            const lines = text.split("\n");
            const lineHeight = px + 10;

            lines.forEach((line, i) => {
                ctx.fillText(line, x + width / 2, y + height + 40 + i * lineHeight);
            });
        };

        if (index.avatar.state) {
            let avatarURL = member.user.displayAvatarURL({ format: "png", size: 1024 });
            let avatar = await Canvas.loadImage(avatarURL);

            let { x, y, width, height, rounded, rotation, borderColor, borderWidth, borderState } = index.avatar;

            ctx.save();

            if (rotation !== 0) {
                ctx.translate(x + width / 2, y + height / 2);
                ctx.rotate(rotation * Math.PI / 180);
                ctx.translate(-x - width / 2, -y - height / 2);
            }

            if (rounded) {

                if (borderState) {
                    ctx.beginPath();
                    ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                    ctx.lineWidth = borderWidth;
                    ctx.strokeStyle = borderColor;
                    ctx.stroke();
                    ctx.closePath();
                }

                ctx.beginPath();
                ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                ctx.closePath();
                ctx.clip();
            } else if (borderState) {

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.lineWidth = borderWidth;
                ctx.strokeStyle = borderColor;
                ctx.stroke();
                ctx.closePath();

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.closePath();
                ctx.clip();
            }

            ctx.drawImage(avatar, x, y, width, height);
            ctx.restore();
        }

        if (index.icon.state) {
            let iconURL = member.guild.iconURL({ format: "png", size: 1024 });
            let icon = await Canvas.loadImage(iconURL);

            let { x, y, width, height, rounded, rotation, borderColor, borderWidth, borderState } = index.icon;

            ctx.save();

            if (rotation !== 0) {
                ctx.translate(x + width / 2, y + height / 2);
                ctx.rotate(rotation * Math.PI / 180);
                ctx.translate(-x - width / 2, -y - height / 2);
            }

            if (rounded) {

                if (borderState) {
                    ctx.beginPath();
                    ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                    ctx.lineWidth = borderWidth;
                    ctx.strokeStyle = borderColor;
                    ctx.stroke();
                    ctx.closePath();
                }

                ctx.beginPath();
                ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2, true);
                ctx.closePath();
                ctx.clip();
            } else if (borderState) {

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.lineWidth = borderWidth;
                ctx.strokeStyle = borderColor;
                ctx.stroke();
                ctx.closePath();

                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.closePath();
                ctx.clip();
            }

            ctx.drawImage(icon, x, y, width, height);
            ctx.restore();
        }

        let buffer = canvas.toBuffer("image/png");

        let attachment = new AttachmentBuilder(buffer, { name: "join.png" });

        return { embeds: [{ color: data.color, image: { url: 'attachment://join.png' } }], files: [attachment] };
    },
    embeds: async (client, member) => {
        const data = await client.schema.guild.get(client, member.guild);
        const index = data.join.message.embed.content;
        return { embeds: [index] };
    },
    content: async (client, member) => {
        const data = await client.schema.guild.get(client, member.guild);
        const text = await client.build.variable(client, data.join.message.content, member);
        return { content: text };
    },
    embed: async (client, lang, message, color) => {
        const json = client.schema.path().command.administrator.join.embeds?.fields?.value;
        const data = await client.schema.guild.get(client, message.guild);
        const role = await message.guild.channels.cache.get(data.join.role);
        const channel = await message.guild.channels.cache.get(data.join.send.channel);

        const type = data.join.message.type;

        const emedsDetails = {
            state: `${json.state[lang.current]}: ${data.join.state ? '✅' : '❌'}\n`,
            webhook: `${json.webhook[lang.current]}: ${data.join.webhook ? '✅' : '❌'}\n`,
            delete: data.join?.delete?.state !== undefined && data.join.send.type !== "THREAD" ?  `${json.delete[lang.current]}: ${data.join.delete.state ? await client.build.formatTime(data.join.delete.timeout, client, lang) : '❌'}\n` : '',
            role: `${json.role[lang.current]}: ${data.join.role !== null ? `${role?.name} (${client.schema.path().id[lang.current]}: ${data.join.role})` : '❌'}\n`,

            channel: `   ・ ${client.schema.path().command.administrator.join.setting[data.join.send.type][lang.current]}\n`,
            message: `   ・ ${client.schema.path().command.administrator.join.setting[data.join.message.type][lang.current]} ${data.join.message[type.toLowerCase()] !== null ? '✅' : '❌'}\n`,
            threadName: data.join.send.type === "THREAD" ? `${json.threadName[lang.current]}: ${data.join.send.threadName}\n` : '',
        };

        return {
            color: color, image: { url: 'attachment://embed-banner.png' },
            fields: [
                { name: `・${client.schema.path().command.administrator.join.embeds?.title[lang.current]}`, value: `\`\`\`css\n${Object.values(emedsDetails).join('')}\n\`\`\`` },
                { name: "・"+json.channel[lang.current], value: data.join.send.channel !== null ? `\n\`\`\`py\n#${channel?.name} (${client.schema.path().id[lang.current]}: ${data.join.send.channel})\`\`\`` : `\n\`\`\`ml\n${client.schema.path().command.administrator.panel.embeds.fields.value2.log[lang.current]}\`\`\`` },
            ]
        };
    },
    component: async (client, lang, message, boolean) => {

        const json = client.schema.path().command.administrator.join.components;
        const data = await client.schema.guild.get(client, message.guild);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let channelTypeMenu = {
            type: 3, customId: "channelTypeMenu", minValues: 1, maxValues: 1,
            placeholder: client.schema.path().command.administrator.panel.components.moduleMenu.placeholder[lang.current],
            options: (await Promise.all(data.join.send.actions.map(async (s) => ({
                label: client.schema.path().command.administrator.join.setting[s][lang.current],
                value: s,
                default: s === data.join.send.type,
            })))).filter(Boolean)
        };
        menus.push(channelTypeMenu);

        let messageTypeMenu = {
            type: 3, customId: "messageTypeMenu", minValues: 1, maxValues: 1,
            placeholder: client.schema.path().command.administrator.panel.components.moduleMenu.placeholder[lang.current],
            options: (await Promise.all(data.join.message.actions.map(async (m) => ({
                label: client.schema.path().command.administrator.join.setting[m][lang.current],
                value: m,
                default: m === data.join.message.type,
            })))).filter(Boolean)
        };
        menus.push(messageTypeMenu);

        const default_channel = data.join.send.channel !== null ? [{id: data.join.send.channel, type: "channel"}] : []

        let channelMenu = {
            type: 8, customID: "channelMenu", minValues: 0, maxValues: 1,
            placeholder: json.channelMenu.placeholder[lang.current],
            channel_types: [0], default_values: default_channel
        };
        menus.push(channelMenu);

        const default_role = data.join.role !== null ? [{id: data.join.role, type: "role"}] : []

        let roleMenu = {
            type: 6, customID: "roleMenu", minValues: 0, maxValues: 1,
            placeholder: json.roleMenu.placeholder[lang.current],
            default_values: default_role
        };
        menus.push(roleMenu);

        let stateButton = {
            type: 2,
            style: 2,
            customID: "state",
            label: data.join.state ? client.schema.path().command.administrator.panel.components.stateButton.label.disable[lang.current] : client.schema.path().command.administrator.panel.components.stateButton.label.enable[lang.current],
            emoji: data.join.state ? emojiService.toComponent('state_enabled') : emojiService.toComponent('state_disabled')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, stateButton);

        let webhookButton = {
            type: 2,
            style: data.join.webhook ? 3 : 2,
            customID: "webhook",
            label: client.schema.path().command.administrator.join.embeds?.fields?.value.webhook[lang.current],
            emoji: emojiService.toComponent('webhook_hook')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, webhookButton);

        if (data.join.send.type === "THREAD") {
            let threadButton = {
                type: 2,
                style: 2,
                label: client.schema.path().command.administrator.join.setting.THREAD[lang.current],
                customID: "thread",
                emoji: emojiService.toComponent('thread_channel')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, threadButton);
        };

        if (data.join.message.type === "IMAGE") {
            let imageButton = {
                type: 2,
                style: 2,
                label: client.schema.path().command.administrator.join.components.image[lang.current],
                customID: "image",
                emoji: emojiService.toComponent('image_picture')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, imageButton);
        };

        if (data.join.message.type === "CONTENT") {

            let msgButton = {
                type: 2,
                style: 2,
                label: client.schema.path().command.administrator.join.components.message[lang.current],
                customID: "messages",
                emoji: emojiService.toComponent('message_chat'),
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, msgButton);

            let varButton = {
                type: 2,
                style: 2,
                customID: "variable",
                emoji: emojiService.toComponent('variable_brackets'),
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, varButton);
        }

        if (data.join.message.type === "EMBED") {
            let embedButton = {
                type: 2,
                style: 2,
                label: client.schema.path().command.administrator.join.components.embed[lang.current],
                customID: "embed",
                emoji: emojiService.toComponent('embed_card')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, embedButton);
        };

        if (data.join?.delete?.state !== undefined && data.join.send.type !== "THREAD") {
            let deleteButton = {
                type: 2,
                style: data.join?.delete?.state ? 3 : 2,
                label: client.schema.path().command.administrator.join.components.delete[lang.current],
                customID: "delete",
                emoji: emojiService.toComponent('auto_delete')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, deleteButton);
        };

        if (data.join?.delete?.state !== undefined && data.join?.delete?.state && data.join.send.type !== "THREAD") {
            let deleteTimeoutButton = {
                type: 2, style: 2, customID: "interval",
                label: client.schema.path().command.administrator.panel.components.timeButton.label[lang.current],
                emoji: emojiService.toComponent('timer_interval')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, deleteTimeoutButton);
        };

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    componentImage: async (client, lang, message, boolean) => {

        const data = await client.schema.guild.get(client, message.guild);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let imageMenu = {
            type: 3, customID: "imageMenu", minValues: 1, maxValues: 1,
            placeholder: client.schema.path().command.administrator.image.components.iDmenu.placeholder[lang.current],
            options: (await Promise.all(data.image?.map(async (image) => ({
                label: image.id,
                value: image.id,
                emoji: emojiService.toComponent('image_picture')
            })))).filter(Boolean)
        };
        if (0 >= data.image.length) {
            imageMenu.options.push({ label: "None", value: "none", });
            imageMenu.placeholder = client.schema.path().command.administrator.join.components.none[lang.current];
            imageMenu.disabled = true;
        };
        menus.push(imageMenu);

        let returnButton = {
            type: 2,
            style: 2,
            customID: "return",
            emoji: emojiService.toComponent('return_back')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, returnButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    },
    componentEmbed: async (client, lang, message, boolean) => {

        const json = client.schema.path().command.administrator.embed.components;
        const data = await client.schema.guild.get(client, message.guild);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];

        let embedMenu = {
            type: 3, customID: "embedMenu", minValues: 1, maxValues: 1,
            placeholder: client.schema.path().command.administrator.embed.components.iDmenu.placeholder[lang.current],
            options: (await Promise.all(data.embed?.map(async (embed) => ({
                label: embed.id,
                value: embed.id,
                emoji: emojiService.toComponent('embed_card')
            })))).filter(Boolean)
        };
        if (0 >= data.embed.length) {
            embedMenu.options.push({ label: "None", value: "none", });
            embedMenu.placeholder = client.schema.path().command.administrator.join.components.none[lang.current];
            embedMenu.disabled = true;
        };
        menus.push(embedMenu);

        let returnButton = {
            type: 2,
            style: 2,
            customID: "return",
            emoji: emojiService.toComponent('return_back')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, returnButton);

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    }
},
};
