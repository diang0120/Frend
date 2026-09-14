# 🤖 Discord AIO Bot

Bot Discord đa năng viết bằng **Node.js + discord.js v14**, hỗ trợ song song **slash command** (`/`) và **prefix command** (`d!`).

## ✨ Tính năng

| Tính năng | Mô tả |
|---|---|
| 📌 Sticky Message | Ghim 1 tin nhắn luôn hiện ở cuối kênh, tự động repost mỗi khi có tin nhắn mới |
| 💬 Auto Responder | Tự động trả lời khi tin nhắn chứa (hoặc trùng khớp) một từ khoá |
| 🎭 Auto Role | Tự động gán role cho thành viên mới khi họ join server |
| ⚙️ Help / Ping | Lệnh tiện ích cơ bản |

Dữ liệu được lưu trong các file JSON tại thư mục `data/` — không cần cài đặt database rời, chạy được trên mọi VPS/hosting kể cả gói free.

## 📦 Cài đặt

```bash
npm install
```

## 🔑 Cấu hình

1. Vào https://discord.com/developers/applications → tạo application mới (hoặc chọn app có sẵn).
2. Tab **Bot** → bấm **Reset Token** để lấy token, đồng thời bật 2 toggle sau (rất quan trọng, thiếu sẽ không hoạt động):
   - `SERVER MEMBERS INTENT`
   - `MESSAGE CONTENT INTENT`
3. Tab **General Information** → copy **Application ID** (đây là `CLIENT_ID`).
4. Copy file `.env.example` thành `.env` rồi điền vào:

```env
TOKEN=token_bot_cua_ban
CLIENT_ID=application_id_cua_ban
GUILD_ID=id_server_dung_de_test   # tuỳ chọn, để trống nếu muốn đăng ký global
```

> 💡 Cách lấy ID server: bật Developer Mode trong Discord (Settings > Advanced), chuột phải vào server → Copy Server ID.

5. **Mời bot vào server**: vào tab **OAuth2 → URL Generator**, tick scope `bot` và `applications.commands`, phần quyền (permissions) tối thiểu cần: `Manage Roles`, `Manage Messages`, `Send Messages`, `Read Message History`, `View Channels`. Dùng link được tạo ra để mời bot.

## 🚀 Chạy bot

Đăng ký slash command trước (chỉ cần chạy lại khi thêm/sửa lệnh):

```bash
npm run deploy
```

Sau đó khởi động bot:

```bash
npm start
```

Nếu thấy dòng `✅ Đã đăng nhập với tên: ...` là bot đã online thành công.

## 🕹️ Cách dùng

Gõ `/help` hoặc `d!help` trong server để xem đầy đủ danh sách lệnh. Tóm tắt:

```
/sticky set [#kênh] <nội dung>
/sticky remove [#kênh]
/sticky list

/autoresponder add "từ khoá" <phản hồi>
/autoresponder remove "từ khoá"
/autoresponder list

/autorole add @role
/autorole remove @role
/autorole list

/ping
```

Prefix command tương ứng dùng `d!` thay vì `/`, ví dụ:
```
d!sticky set #thong-bao Chào mừng bạn đến với server!
d!autoresponder add "shop" Xem shop tại #shop nhé!
d!autorole add @Thành viên
```

⚠️ Các lệnh `sticky`, `autoresponder`, `autorole` yêu cầu quyền **Manage Server** hoặc **Manage Roles** để sử dụng.

## 🗂️ Cấu trúc project

```
discord-aio-bot/
├── index.js              # File khởi động chính, tự load commands + events
├── deploy-commands.js     # Script đăng ký slash command lên Discord API
├── config.json            # Cấu hình chung (prefix, màu embed, cooldown...)
├── .env                    # Token & ID (KHÔNG commit lên git)
├── commands/               # Mỗi file = 1 lệnh (dùng chung cho slash + prefix)
├── events/                 # Xử lý sự kiện Discord (message, member join,...)
├── utils/CommandContext.js # Lớp hợp nhất slash/prefix thành 1 interface chung
└── database/db.js          # Kho lưu trữ JSON đơn giản
└── data/                   # Nơi lưu file .json dữ liệu (tự sinh ra khi chạy)
```

## ➕ Mở rộng thêm tính năng

Kiến trúc được thiết kế để dễ thêm lệnh mới:

1. Tạo file mới trong `commands/`, export `{ name, data (SlashCommandBuilder), execute(ctx) }`.
2. Bot tự động load file đó khi khởi động — không cần sửa `index.js`.
3. Dùng các hàm có sẵn trong `ctx` (`ctx.reply()`, `ctx.getString()`, `ctx.getRole()`, `ctx.getChannel()`...) để code chạy được cho cả slash lẫn prefix mà không cần viết 2 lần logic.

Một vài ý tưởng để mở rộng thêm: welcome/leave message, hệ thống leveling/XP, moderation (kick/ban/mute/warn), reaction role, logging, ticket system...

## ❓ Xử lý lỗi thường gặp

- **Bot không phản hồi prefix command / autoresponder**: kiểm tra đã bật `MESSAGE CONTENT INTENT` trong Developer Portal chưa.
- **Autorole không hoạt động**: role của bot phải được kéo **cao hơn** role muốn tự động gán trong Server Settings → Roles.
- **Slash command không hiện ra**: nếu dùng `GUILD_ID` thì có hiệu lực ngay; nếu để trống (đăng ký global) có thể mất tới 1 giờ để Discord cập nhật.
- **Sticky message bị gỡ nhưng vẫn còn 1 bản trong kênh**: bot cần quyền `Manage Messages` trong kênh đó để tự xoá tin nhắn cũ.
