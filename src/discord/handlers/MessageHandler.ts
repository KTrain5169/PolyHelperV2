import { type Message, MessageType } from 'discord.js';
import { getMentionsWithRoles, hasAnyTargetRole } from '../../utils/discordUtils.ts';
import type DiscordManager from '../DiscordManager.ts';

/** Amount of target role member pings needed to trigger the alert */
const STAFF_PING_ALERT_THRESHOLD = 3;
const STAFF_PING_ALERT_MESSAGE = 'Please do not ping our support team excessively. We are humans with lives too.';

class MessageHandler {
  /** Running amount of target role member pings across consecutive ticket messages, per thread id */
  private readonly staffPingCounts = new Map<string, number>();

  constructor(private readonly discord: DiscordManager) {}

  async onMessage(message: Message) {
    if (message.type === MessageType.ThreadCreated) await this.onThreadCreated(message);
    if (message.channel.isThread() && !message.author.bot) await this.onTicketMessage(message);
  }

  private async onThreadCreated(message: Message) {
    if (message.author.id !== message.client.user.id) return;
    await message.delete().catch();
  }

  private async onTicketMessage(message: Message) {
    const ticket = this.discord.application.database.getTicketByThreadId(message.channelId);
    if (!ticket) return;
    if (ticket.closed) {
      this.staffPingCounts.delete(message.channelId);
      return;
    }
    const hasMessageFromOwner = ticket.hasMessageFromOwner || message.author.id === ticket.owner;
    this.discord.application.database.updateTicket({
      ...ticket.toJSON(),
      lastMessageTimestamp: message.createdTimestamp,
      inactivityNoticeId: null,
      hasMessageFromOwner: hasMessageFromOwner ? 1 : 0
    });
    await this.onStaffPingCheck(message);
  }

  private async onStaffPingCheck(message: Message) {
    const mentioned = await getMentionsWithRoles(message);

    // A message without a target role mention resets the counter
    if (mentioned.length === 0) {
      this.staffPingCounts.delete(message.channelId);
      return;
    }

    // A message sent by a member with one of the target roles also resets the counter
    const author = message.member ?? (await message.guild?.members.fetch(message.author.id).catch(() => null));
    if (author && hasAnyTargetRole(author)) {
      this.staffPingCounts.delete(message.channelId);
      return;
    }

    const pings = (this.staffPingCounts.get(message.channelId) ?? 0) + mentioned.length;
    if (pings < STAFF_PING_ALERT_THRESHOLD) {
      this.staffPingCounts.set(message.channelId, pings);
      return;
    }

    // Reset the counter so the alert doesn't fire again on the next message
    this.staffPingCounts.set(message.channelId, 0);
    if (message.channel.isSendable()) {
      await message.reply({ content: STAFF_PING_ALERT_MESSAGE });
    }
  }
}

export default MessageHandler;
