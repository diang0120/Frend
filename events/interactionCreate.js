const { Events } = require('discord.js');
const CommandContext = require('../utils/CommandContext');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) return;

    // Kiểm tra quyền hạn (nếu command có yêu cầu)
    if (command.permissions && interaction.inGuild()) {
      const missing = interaction.memberPermissions?.missing(command.permissions) ?? [];
      if (missing.length > 0) {
        return interaction.reply({
          content: `⛔ Bạn thiếu quyền: \`${missing.join(', ')}\` để dùng lệnh này.`,
          ephemeral: true,
        });
      }
    }

    try {
      const ctx = new CommandContext({ interaction });
      await command.execute(ctx);
    } catch (err) {
      console.error(`[interactionCreate] Lỗi khi thực thi lệnh "${interaction.commandName}":`, err);
      const errorPayload = { content: '❌ Đã xảy ra lỗi khi thực thi lệnh này.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorPayload).catch(() => {});
      } else {
        await interaction.reply(errorPayload).catch(() => {});
      }
    }
  },
};
