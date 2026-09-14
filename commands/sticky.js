const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } = require('discord.js');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: 'sticky',
  description: 'Quản lý sticky message (tin nhắn luôn ghim ở cuối kênh)',
  permissions: [PermissionFlagsBits.ManageGuild],
  usage: [
    'd!sticky set [#kênh] <nội dung>',
    'd!sticky remove [#kênh]',
    'd!sticky list',
  ],

  data: new SlashCommandBuilder()
    .setName('sticky')
    .setDescription('Quản lý sticky message (tin nhắn luôn ghim ở cuối kênh)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Đặt sticky message cho một kênh')
        .addStringOption((opt) =>
          opt.setName('noidung').setDescription('Nội dung tin nhắn sticky').setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('kenh')
            .setDescription('Kênh áp dụng (mặc định: kênh hiện tại)')
            .addChannelTypes(ChannelType.GuildText)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Xoá sticky message của một kênh')
        .addChannelOption((opt) =>
          opt
            .setName('kenh')
            .setDescription('Kênh áp dụng (mặc định: kênh hiện tại)')
            .addChannelTypes(ChannelType.GuildText)
        )
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Xem danh sách sticky message trong server')),

  async execute(ctx) {
    const sub = ctx.isSlash
      ? ctx.interaction.options.getSubcommand()
      : (ctx.args[0] || '').toLowerCase();

    if (!['set', 'remove', 'list'].includes(sub)) {
      return ctx.reply(
        `Cú pháp không hợp lệ. Dùng:\n${this.usage.map((u) => `\`${u}\``).join('\n')}`
      );
    }

    const guildId = ctx.guild.id;
    const guildStickies = db.sticky.get(guildId, {});

    if (sub === 'list') {
      const entries = Object.entries(guildStickies);
      if (entries.length === 0) return ctx.reply('📌 Server này chưa có sticky message nào.');

      const embed = new EmbedBuilder()
        .setTitle('📌 Danh sách Sticky Message')
        .setColor(config.embedColor)
        .setDescription(
          entries
            .map(([channelId, data]) => `<#${channelId}> — ${data.content.slice(0, 80)}${data.content.length > 80 ? '…' : ''}`)
            .join('\n')
        );
      return ctx.reply({ embeds: [embed] });
    }

    if (sub === 'set') {
      let targetChannel;
      let content;

      if (ctx.isSlash) {
        targetChannel = ctx.getChannel('kenh') || ctx.channel;
        content = ctx.getString('noidung');
      } else {
        // d!sticky set [#kenh] <noi dung>
        const maybeChannelToken = ctx.args[1];
        if (ctx.isChannelMentionToken(maybeChannelToken)) {
          targetChannel = ctx.getChannel(null, 1);
          content = ctx.getRemainingText(2);
        } else {
          targetChannel = ctx.channel;
          content = ctx.getRemainingText(1);
        }
      }

      if (!content) {
        return ctx.reply('⚠️ Bạn cần nhập nội dung cho sticky message.');
      }
      if (targetChannel.type !== ChannelType.GuildText) {
        return ctx.reply('⚠️ Sticky message chỉ áp dụng được cho kênh văn bản (text channel).');
      }

      // Gửi tin nhắn sticky đầu tiên ngay lập tức
      const botPerms = targetChannel.permissionsFor(ctx.guild.members.me);
      if (!botPerms?.has(PermissionFlagsBits.SendMessages) || !botPerms?.has(PermissionFlagsBits.ManageMessages)) {
        return ctx.reply(
          `⚠️ Bot cần quyền **Send Messages** và **Manage Messages** trong ${targetChannel} để dùng sticky message.`
        );
      }

      const sentMessage = await targetChannel.send({
        embeds: [
          new EmbedBuilder().setDescription(content).setColor(config.embedColor).setFooter({ text: '📌 Sticky Message' }),
        ],
      });

      guildStickies[targetChannel.id] = {
        content,
        messageId: sentMessage.id,
        lastPostedAt: Date.now(),
      };
      db.sticky.set(guildId, guildStickies);

      return ctx.reply(`✅ Đã đặt sticky message cho ${targetChannel}.`);
    }

    if (sub === 'remove') {
      let targetChannel;
      if (ctx.isSlash) {
        targetChannel = ctx.getChannel('kenh') || ctx.channel;
      } else {
        const maybeChannelToken = ctx.args[1];
        targetChannel = ctx.isChannelMentionToken(maybeChannelToken) ? ctx.getChannel(null, 1) : ctx.channel;
      }

      if (!guildStickies[targetChannel.id]) {
        return ctx.reply(`ℹ️ ${targetChannel} không có sticky message nào đang hoạt động.`);
      }

      const oldEntry = guildStickies[targetChannel.id];
      delete guildStickies[targetChannel.id];
      db.sticky.set(guildId, guildStickies);

      // Cố gắng xoá tin nhắn sticky cũ trên kênh (bỏ qua nếu đã bị xoá thủ công trước đó)
      try {
        const oldMsg = await targetChannel.messages.fetch(oldEntry.messageId);
        await oldMsg.delete();
      } catch {
        /* tin nhắn có thể đã bị xoá, bỏ qua lỗi */
      }

      return ctx.reply(`✅ Đã xoá sticky message của ${targetChannel}.`);
    }
  },
};
