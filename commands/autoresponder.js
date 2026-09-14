const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: 'autoresponder',
  aliases: ['ar', 'autorespond'],
  description: 'Quản lý phản hồi tự động theo từ khoá',
  permissions: [PermissionFlagsBits.ManageGuild],
  usage: [
    'd!autoresponder add "từ khoá" nội dung phản hồi',
    'd!autoresponder remove "từ khoá"',
    'd!autoresponder list',
  ],

  data: new SlashCommandBuilder()
    .setName('autoresponder')
    .setDescription('Quản lý phản hồi tự động theo từ khoá')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Thêm một phản hồi tự động')
        .addStringOption((opt) => opt.setName('tukhoa').setDescription('Từ khoá kích hoạt').setRequired(true))
        .addStringOption((opt) => opt.setName('phanhoi').setDescription('Nội dung bot sẽ trả lời').setRequired(true))
        .addBooleanOption((opt) =>
          opt.setName('chinhxac').setDescription('Chỉ khớp khi tin nhắn TRÙNG KHỚP hoàn toàn từ khoá (mặc định: chứa từ khoá)')
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Xoá một phản hồi tự động')
        .addStringOption((opt) => opt.setName('tukhoa').setDescription('Từ khoá cần xoá').setRequired(true))
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Xem danh sách phản hồi tự động')),

  async execute(ctx) {
    const sub = ctx.isSlash
      ? ctx.interaction.options.getSubcommand()
      : (ctx.args[0] || '').toLowerCase();

    if (!['add', 'remove', 'list'].includes(sub)) {
      return ctx.reply(`Cú pháp không hợp lệ. Dùng:\n${this.usage.map((u) => `\`${u}\``).join('\n')}`);
    }

    const guildId = ctx.guild.id;
    const list = db.autoresponders.get(guildId, []);

    if (sub === 'list') {
      if (list.length === 0) return ctx.reply('💬 Server này chưa có phản hồi tự động nào.');
      const embed = new EmbedBuilder()
        .setTitle('💬 Danh sách Auto Responder')
        .setColor(config.embedColor)
        .setDescription(
          list
            .map(
              (e, i) =>
                `**${i + 1}.** \`${e.trigger}\` (${e.exact ? 'trùng khớp' : 'chứa từ khoá'}) → ${e.response.slice(0, 60)}${
                  e.response.length > 60 ? '…' : ''
                }`
            )
            .join('\n')
        );
      return ctx.reply({ embeds: [embed] });
    }

    if (sub === 'add') {
      let trigger, response, exact;

      if (ctx.isSlash) {
        trigger = ctx.getString('tukhoa');
        response = ctx.getString('phanhoi');
        exact = ctx.interaction.options.getBoolean('chinhxac') ?? false;
      } else {
        const raw = ctx.getRemainingText(1);
        const quoted = raw.match(/^"([^"]+)"\s*(.*)$/s);
        if (quoted) {
          trigger = quoted[1].trim();
          response = quoted[2].trim();
        } else {
          const parts = raw.split(/\s+/);
          trigger = parts.shift();
          response = parts.join(' ').trim();
        }
        exact = false;
      }

      if (!trigger || !response) {
        return ctx.reply(
          '⚠️ Thiếu từ khoá hoặc nội dung phản hồi.\nVí dụ: `d!autoresponder add "chào bot" Xin chào! Rất vui được gặp bạn.`'
        );
      }

      const existingIndex = list.findIndex((e) => e.trigger.toLowerCase() === trigger.toLowerCase());
      if (existingIndex !== -1) {
        list[existingIndex] = { trigger, response, exact };
      } else {
        list.push({ trigger, response, exact });
      }
      db.autoresponders.set(guildId, list);

      return ctx.reply(`✅ Đã lưu phản hồi tự động cho từ khoá \`${trigger}\`.`);
    }

    if (sub === 'remove') {
      let trigger;
      if (ctx.isSlash) {
        trigger = ctx.getString('tukhoa');
      } else {
        const raw = ctx.getRemainingText(1);
        const quoted = raw.match(/^"([^"]+)"$/);
        trigger = quoted ? quoted[1].trim() : raw.trim();
      }

      const index = list.findIndex((e) => e.trigger.toLowerCase() === trigger?.toLowerCase());
      if (index === -1) {
        return ctx.reply(`ℹ️ Không tìm thấy từ khoá \`${trigger}\`.`);
      }
      list.splice(index, 1);
      db.autoresponders.set(guildId, list);

      return ctx.reply(`✅ Đã xoá phản hồi tự động cho từ khoá \`${trigger}\`.`);
    }
  },
};
