/**
 * CommandContext hợp nhất Interaction (slash command) và Message (prefix command)
 * thành một interface chung, để mỗi command chỉ cần viết logic 1 lần cho cả 2 loại.
 */
/**
 * Bỏ qua N "token" (tách bởi khoảng trắng/xuống dòng) ở đầu chuỗi, trả về phần còn lại
 * NGUYÊN VẸN (giữ nguyên xuống dòng, khoảng trắng kép...) thay vì ghép lại bằng join(' ').
 */
function skipTokens(text, count) {
  let remaining = text;
  for (let i = 0; i < count; i++) {
    remaining = remaining.replace(/^\s+/, '');
    const match = remaining.match(/^\S+/);
    if (!match) return '';
    remaining = remaining.slice(match[0].length);
  }
  return remaining.replace(/^\s+/, '');
}

class CommandContext {
  constructor({ interaction = null, message = null, args = [], rawContent = '' }) {
    this.interaction = interaction;
    this.message = message;
    this.isSlash = Boolean(interaction);
    this.args = args;
    // Chuỗi gốc còn nguyên xuống dòng (chỉ dùng cho prefix command) - dùng cho các nội dung nhiều dòng
    this.rawContent = rawContent;

    const source = interaction || message;
    this.client = source.client;
    this.guild = source.guild;
    this.channel = source.channel;
    this.member = interaction ? interaction.member : message.member;
    this.user = interaction ? interaction.user : message.author;
  }

  /** Trả lời command, dùng chung cho cả slash và prefix */
  async reply(options) {
    if (typeof options === 'string') options = { content: options };

    if (this.isSlash) {
      if (this.interaction.deferred || this.interaction.replied) {
        return this.interaction.editReply(options);
      }
      return this.interaction.reply(options);
    }

    return this.message.reply({ ...options, allowedMentions: { repliedUser: false } });
  }

  /** Lấy tham số dạng chuỗi: theo tên option (slash) hoặc theo vị trí args (prefix) */
  getString(name, argIndex) {
    if (this.isSlash) return this.interaction.options.getString(name);
    return this.args[argIndex] ?? null;
  }

  /** Lấy channel: theo option (slash) hoặc mention/ID trong args (prefix). Mặc định là kênh hiện tại */
  getChannel(name, argIndex) {
    if (this.isSlash) {
      const ch = this.interaction.options.getChannel(name);
      return ch || this.channel;
    }
    const raw = this.args[argIndex];
    if (!raw || !/^<#\d+>$/.test(raw)) return this.channel;
    const id = raw.replace(/[<#>]/g, '');
    return this.guild.channels.cache.get(id) || this.channel;
  }

  /** Kiểm tra 1 token args có phải là mention kênh hợp lệ không (để biết có nên "tiêu thụ" nó không) */
  isChannelMentionToken(token) {
    return Boolean(token && /^<#\d+>$/.test(token));
  }

  /** Lấy role: theo option (slash) hoặc mention/ID/tên trong args (prefix) */
  getRole(name, argIndex) {
    if (this.isSlash) return this.interaction.options.getRole(name);
    const raw = this.args[argIndex];
    if (!raw) return null;
    const id = raw.replace(/[<@&>]/g, '');
    return (
      this.guild.roles.cache.get(id) ||
      this.guild.roles.cache.find((r) => r.name.toLowerCase() === raw.toLowerCase()) ||
      null
    );
  }

  /**
   * Lấy phần văn bản còn lại sau khi bỏ qua `startIndex` token đầu (subcommand, mention kênh...).
   * Giữ NGUYÊN xuống dòng gốc người dùng gõ (khác với join(' ') làm gộp mọi dòng thành 1).
   */
  getRemainingText(startIndex) {
    if (this.isSlash) return this.args.slice(startIndex).join(' ').trim();
    return skipTokens(this.rawContent, startIndex);
  }
}

module.exports = CommandContext;
