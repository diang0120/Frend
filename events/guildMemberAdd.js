const { Events, PermissionFlagsBits } = require('discord.js');
const db = require('../database/db');
const config = require('../config.json');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    if (config.autoRoleSkipBots && member.user.bot) return;

    const roleIds = db.autoroles.get(member.guild.id, []);
    if (roleIds.length === 0) return;

    const botMember = member.guild.members.me;
    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      console.warn(`[autoRole] Bot thiếu quyền Manage Roles ở server ${member.guild.name} (${member.guild.id}).`);
      return;
    }

    for (const roleId of roleIds) {
      const role = member.guild.roles.cache.get(roleId);
      if (!role) continue; // role đã bị xoá khỏi server
      if (role.managed || role.position >= botMember.roles.highest.position) continue; // bot không đủ quyền gán

      try {
        await member.roles.add(role, 'Auto role khi tham gia server');
      } catch (err) {
        console.error(`[autoRole] Không thể gán role ${role.name} cho ${member.user.tag}:`, err.message);
      }
    }
  },
};
