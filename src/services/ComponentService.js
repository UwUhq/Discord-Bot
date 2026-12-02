const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelSelectMenuBuilder,
    ComponentType,
    RoleSelectMenuBuilder,
    StringSelectMenuBuilder,
    UserSelectMenuBuilder,
} = require('discord.js');
const emojiService = require('./EmojiService');

class ComponentService {

    async load() {
        return new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('loading')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(emojiService.resolve('loading_spinner'))
                .setDisabled(true)
        );
    }

    async row(components) {
        const actionRow = new ActionRowBuilder();
        components.forEach((component) => actionRow.addComponents(component));
        return actionRow;
    }

    async button(label = '', customId, style, emoji = null, disabled = false) {
        const button = new ButtonBuilder()
            .setCustomId(customId)
            .setStyle(style)
            .setDisabled(disabled);

        if (label) button.setLabel(label);
        if (emoji) button.setEmoji(emoji);

        return button;
    }

    async disable(interaction) {
        try {
            if (!interaction.components || !Array.isArray(interaction.components)) {
                return [];
            }

            const message = await interaction?.channel?.messages?.fetch(interaction?.id).catch(() => null);
            const target = message || interaction;

            return target.components.map((actionRow) => {
                const updated = actionRow.components.map((component) => {
                    switch (component.type) {
                        case ComponentType.Button:
                            return ButtonBuilder.from(component).setDisabled(true);
                        case ComponentType.StringSelect:
                            return StringSelectMenuBuilder.from(component).setDisabled(true);
                        case ComponentType.ChannelSelect:
                            return ChannelSelectMenuBuilder.from(component).setDisabled(true);
                        case ComponentType.RoleSelect:
                            return RoleSelectMenuBuilder.from(component).setDisabled(true);
                        case ComponentType.UserSelect:
                            return UserSelectMenuBuilder.from(component).setDisabled(true);
                        default:
                            return component;
                    }
                });
                return new ActionRowBuilder().addComponents(updated);
            });
        } catch (error) {
            console.error('[Component] Failed to disable components:', error.message);
            return [];
        }
    }
}

module.exports = ComponentService;
