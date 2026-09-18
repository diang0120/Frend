const { Events, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const CommandContext = require('../utils/CommandContext');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.guild) return; // chỉ xử lý trong server, bỏ qua DM

    // Chỉ chặn tin nhắn do CHÍNH bot này gửi (vd: tin nhắn sticky nó vừa post) để tránh vòng lặp vô hạn.
    // Tin nhắn từ CÁC BOT KHÁC vẫn được xử lý bên dưới cho phần sticky.
    if (message.author.id === message.client.user.id) return;

    // Prefix command & auto responder: chỉ nên phản hồi người dùng thật,
    // tránh việc 2 bot vô tình trả lời qua lại nhau vô tận.
    if (!message.author.bot) {
      await handlePrefixCommand(message);
      await handleAutoResponder(message);
    }

    // Sticky message: phải repost mỗi khi có tin nhắn MỚI trong kênh, kể cả tin nhắn đến từ bot khác.
    await handleStickyRepost(message);
  },
};

async function handlePrefixCommand(message) {
  const prefix = config.prefix;
  if (!message.content.startsWith(prefix)) return;

  // Tách riêng "tên lệnh" (token đầu tiên) và "phần còn lại" - phần còn lại GIỮ NGUYÊN
  // xuống dòng/khoảng trắng gốc để các lệnh như sticky/autoresponder không bị gộp dòng.
  const withoutPrefix = message.content.slice(prefix.length).replace(/^\s+/, '');
  if (!withoutPrefix) return;

  const firstWhitespaceIndex = withoutPrefix.search(/\s/);
  const commandName = (firstWhitespaceIndex === -1 ? withoutPrefix : withoutPrefix.slice(0, firstWhitespaceIndex)).toLowerCase();
  const rawContent = firstWhitespaceIndex === -1 ? '' : withoutPrefix.slice(firstWhitespaceIndex + 1);
  if (!commandName) return;

  const command =
    message.client.commands.get(commandName) ||
    [...message.client.commands.values()].find((c) => c.aliases?.includes(commandName));
  if (!command) return;

  if (command.permissions) {
    const missing = message.member?.permissions.missing(command.permissions) ?? [];
    if (missing.length > 0) {
      return message.reply(`⛔ Bạn thiếu quyền: \`${missing.join(', ')}\` để dùng lệnh này.`);
    }
  }

  // args dạng tách theo khoảng trắng - dùng để nhận diện subcommand/mention (những token ngắn, không cần giữ xuống dòng)
  const args = rawContent.trim().length ? rawContent.trim().split(/\s+/) : [];

  try {
    const ctx = new CommandContext({ message, args, rawContent });
    await command.execute(ctx);
  } catch (err) {
    console.error(`[messageCreate] Lỗi khi thực thi lệnh "${commandName}":`, err);
    await message.reply('❌ Đã xảy ra lỗi khi thực thi lệnh này.').catch(() => {});
  }
}

async function handleAutoResponder(message) {
  const list = db.autoresponders.get(message.guild.id, []);
  if (list.length === 0) return;

  const content = message.content.toLowerCase();
  const match = list.find((entry) =>
    entry.exact ? content === entry.trigger.toLowerCase() : content.includes(entry.trigger.toLowerCase())
  );

  if (match) {
    await message.channel.send({ content: match.response, allowedMentions: { repliedUser: false } }).catch(() => {});
  }
}

async function handleStickyRepost(message) {
  const guildStickies = db.sticky.get(message.guild.id, {});
  const entry = guildStickies[message.channel.id];
  if (!entry) return;

  // Debounce: không repost quá dồn dập nếu kênh chat rất nhanh
  const cooldown = config.stickyCooldownMs ?? 3000;
  if (Date.now() - (entry.lastPostedAt || 0) < cooldown) return;

  const botPerms = message.channel.permissionsFor(message.guild.members.me);
  if (!botPerms?.has(PermissionFlagsBits.SendMessages) || !botPerms?.has(PermissionFlagsBits.ManageMessages)) return;

  // Nếu tin nhắn mới nhất trong kênh đã CHÍNH LÀ sticky (không có gì mới ở dưới) thì bỏ qua
  if (entry.messageId === message.id) return;

  try {
    const oldMsg = await message.channel.messages.fetch(entry.messageId).catch(() => null);
    if (oldMsg) await oldMsg.delete().catch(() => {});

    const newMsg = await message.channel.send({
      embeds: [
        new EmbedBuilder().setDescription(entry.content).setColor(config.embedColor).setFooter({ text: '📌 Sticky Message' }),
      ],
    });

    const guildStickiesUpdated = db.sticky.get(message.guild.id, {});
    guildStickiesUpdated[message.channel.id] = {
      ...entry,
      messageId: newMsg.id,
      lastPostedAt: Date.now(),
    };
    db.sticky.set(message.guild.id, guildStickiesUpdated);
  } catch (err) {
    console.error('[stickyRepost] Lỗi khi repost sticky message:', err);
  }
}
