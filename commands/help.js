const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../config.json');

module.exports = {
  name: 'help',
  description: 'Xem danh sách tính năng và lệnh của bot',
  data: new SlashCommandBuilder().setName('help').setDescription('Xem danh sách tính năng và lệnh của bot'),

  async execute(ctx) {
    const p = config.prefix;
    const embed = new EmbedBuilder()
      .setTitle('🤖 Bot AIO — Danh sách tính năng')
      .setColor(config.embedColor)
      .setDescription('Hỗ trợ cả slash command (`/`) và prefix command (`' + p + '`).')
      .addFields(
        {
          name: '📌 Sticky Message',
          value: [
            `\`/sticky set\` hoặc \`${p}sticky set [#kênh] <nội dung>\``,
            `\`/sticky remove\` hoặc \`${p}sticky remove [#kênh]\``,
            `\`/sticky list\` hoặc \`${p}sticky list\``,
          ].join('\n'),
        },
        {
          name: '💬 Auto Responder',
          value: [
            `\`/autoresponder add\` hoặc \`${p}autoresponder add "từ khoá" phản hồi\``,
            `\`/autoresponder remove\` hoặc \`${p}autoresponder remove "từ khoá"\``,
            `\`/autoresponder list\` hoặc \`${p}autoresponder list\``,
          ].join('\n'),
        },
        {
          name: '🎭 Auto Role',
          value: [
            `\`/autorole add\` hoặc \`${p}autorole add @role\``,
            `\`/autorole remove\` hoặc \`${p}autorole remove @role\``,
            `\`/autorole list\` hoặc \`${p}autorole list\``,
          ].join('\n'),
        },
        { name: '⚙️ Khác', value: `\`/ping\`, \`${p}ping\` — kiểm tra độ trễ bot` }
      )
      .setFooter({ text: 'Các lệnh quản lý yêu cầu quyền Manage Server / Manage Roles' });

    return ctx.reply({ embeds: [embed] });
  },
};
