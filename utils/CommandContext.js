/**
 * CommandContext hợp nhất Interaction (slash command) và Message (prefix command)
 * thành một interface chung, để mỗi command chỉ cần viết logic 1 lần cho cả 2 loại.
 */
class CommandContext {
  constructor({ interaction = null, message = null, args = [] }) {
    this.interaction = interaction;
    this.message = message;
    this.isSlash = Boolean(interaction);
    this.args = args;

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

  /** Nối các args còn lại (từ vị trí startIndex) thành 1 chuỗi văn bản */
  getRemainingText(startIndex) {
    return this.args.slice(startIndex).join(' ').trim();
  }
}

module.exports = CommandContext;
