const { Events, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const CommandContext = require('../utils/CommandContext');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    // Bỏ qua tin nhắn của bot (kể cả sticky message do chính bot gửi) để tránh vòng lặp
    if (message.author.bot) return;
    if (!message.guild) return; // chỉ xử lý trong server, bỏ qua DM

    await handlePrefixCommand(message);
    await handleAutoResponder(message);
    await handleStickyRepost(message);
  },
};

async function handlePrefixCommand(message) {
  const prefix = config.prefix;
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const commandName = args.shift()?.toLowerCase();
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

  try {
    const ctx = new CommandContext({ message, args });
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
