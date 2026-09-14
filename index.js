require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');

if (!process.env.TOKEN) {
  console.error('❌ Thiếu TOKEN trong file .env. Hãy copy .env.example thành .env và điền token bot vào.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // cần bật "Server Members Intent" trong Developer Portal
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // cần bật "Message Content Intent" trong Developer Portal
  ],
  partials: [Partials.Channel, Partials.Message],
});

client.commands = new Collection();

// --- Tự động load tất cả command trong thư mục /commands ---
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (!command.name || !command.execute) {
    console.warn(`⚠️ Command trong file ${file} thiếu "name" hoặc "execute", đã bỏ qua.`);
    continue;
  }
  client.commands.set(command.name, command);
}
console.log(`📦 Đã load ${client.commands.size} command(s): ${[...client.commands.keys()].join(', ')}`);

// --- Tự động load tất cả event trong thư mục /events ---
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));

for (const file of eventFiles) {
  const event = require(path.join(eventsPath, file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}
console.log(`📦 Đã load ${eventFiles.length} event(s): ${eventFiles.join(', ')}`);

const port = Number(process.env.PORT || 3000);
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Discord bot is running');
}).listen(port, '0.0.0.0', () => {
  console.log(`🌐 Health server đang lắng nghe cổng ${port}`);
});

client.login(process.env.TOKEN);
