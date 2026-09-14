const { Events, ActivityType } = require('discord.js');
const config = require('../config.json');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`✅ Đã đăng nhập với tên: ${client.user.tag}`);
    console.log(`📊 Đang phục vụ ${client.guilds.cache.size} server(s)`);
    client.user.setPresence({
      activities: [{ name: `${config.prefix}help | /help`, type: ActivityType.Watching }],
      status: 'online',
    });
  },
};
