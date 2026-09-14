const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: 'autorole',
  description: 'Quản lý role tự động gán khi thành viên mới vào server',
  permissions: [PermissionFlagsBits.ManageRoles],
  usage: ['d!autorole add @role', 'd!autorole remove @role', 'd!autorole list'],

  data: new SlashCommandBuilder()
    .setName('autorole')
    .setDescription('Quản lý role tự động gán khi thành viên mới vào server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Thêm role vào danh sách auto role')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role sẽ tự động gán').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Xoá role khỏi danh sách auto role')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role cần xoá').setRequired(true))
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Xem danh sách auto role hiện tại')),

  async execute(ctx) {
    const sub = ctx.isSlash
      ? ctx.interaction.options.getSubcommand()
      : (ctx.args[0] || '').toLowerCase();

    if (!['add', 'remove', 'list'].includes(sub)) {
      return ctx.reply(`Cú pháp không hợp lệ. Dùng:\n${this.usage.map((u) => `\`${u}\``).join('\n')}`);
    }

    const guildId = ctx.guild.id;
    const roleIds = db.autoroles.get(guildId, []);

    if (sub === 'list') {
      if (roleIds.length === 0) return ctx.reply('🎭 Server này chưa có auto role nào.');
      const embed = new EmbedBuilder()
        .setTitle('🎭 Danh sách Auto Role')
        .setColor(config.embedColor)
        .setDescription(roleIds.map((id) => `<@&${id}>`).join('\n'));
      return ctx.reply({ embeds: [embed] });
    }

    const role = ctx.getRole('role', 1);
    if (!role) {
      return ctx.reply('⚠️ Bạn cần chỉ định 1 role hợp lệ (mention hoặc tên role).');
    }

    if (role.managed) {
      return ctx.reply('⚠️ Không thể dùng role do bot/tích hợp khác quản lý (managed role) làm auto role.');
    }

    const botMember = ctx.guild.members.me;
    if (role.position >= botMember.roles.highest.position) {
      return ctx.reply(
        `⚠️ Role ${role} đang cao hơn hoặc bằng role cao nhất của bot. Hãy kéo role của bot lên cao hơn trong Server Settings > Roles.`
      );
    }

    if (sub === 'add') {
      if (roleIds.includes(role.id)) {
        return ctx.reply(`ℹ️ Role ${role} đã có trong danh sách auto role rồi.`);
      }
      roleIds.push(role.id);
      db.autoroles.set(guildId, roleIds);
      return ctx.reply(`✅ Đã thêm ${role} vào danh sách auto role. Thành viên mới vào server sẽ tự động nhận role này.`);
    }

    if (sub === 'remove') {
      if (!roleIds.includes(role.id)) {
        return ctx.reply(`ℹ️ Role ${role} không có trong danh sách auto role.`);
      }
      db.autoroles.set(
        guildId,
        roleIds.filter((id) => id !== role.id)
      );
      return ctx.reply(`✅ Đã xoá ${role} khỏi danh sách auto role.`);
    }
  },
};
