const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',
  data: new SlashCommandBuilder().setName('ping').setDescription('Kiểm tra độ trễ của bot'),

  async execute(ctx) {
    const wsPing = Math.round(ctx.client.ws.ping);
    return ctx.reply(`🏓 Pong! Độ trễ WebSocket: \`${wsPing >= 0 ? wsPing : '...'}ms\``);
  },
};
