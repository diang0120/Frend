require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

const { TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!TOKEN || !CLIENT_ID) {
  console.error('❌ Thiếu TOKEN hoặc CLIENT_ID trong file .env.');
  process.exit(1);
}

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

const commandsData = [];
for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command.data) commandsData.push(command.data.toJSON());
}

const rest = new REST().setToken(TOKEN);

(async () => {
  try {
    console.log(`🚀 Đang đăng ký ${commandsData.length} slash command(s)...`);

    if (GUILD_ID) {
      // Đăng ký theo server cụ thể -> có hiệu lực NGAY LẬP TỨC (phù hợp để test)
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commandsData });
      console.log(`✅ Đã đăng ký thành công cho server ID: ${GUILD_ID}`);
    } else {
      // Đăng ký toàn cục -> có thể mất tới 1 tiếng để cập nhật trên tất cả server
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commandsData });
      console.log('✅ Đã đăng ký thành công trên phạm vi toàn cục (global). Có thể mất tới 1 giờ để hiển thị.');
    }
  } catch (err) {
    console.error('❌ Lỗi khi đăng ký slash command:', err);
  }
})();
