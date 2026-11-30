import BaseScript from '../private/BaseScript.ts';
import EmbedHelper from '../../discord/private/EmbedHelper.ts';
import IntervalScriptMetadataSchedule from '../private/metadata/schedule/IntervalScriptMetadataSchedule.ts';
import ScriptMetadata from '../private/metadata/ScriptMetadata.ts';
import { toError } from '../../utils/miscUtils.ts';
import type Ticket from '../../database/private/Ticket.ts';

class ListUnansweredTicketsScript extends BaseScript {
  private readonly checkedHistory = new Set<string>();
  override readonly metadata = new ScriptMetadata('listUnansweredTickets').setSchedule(
    new IntervalScriptMetadataSchedule('1m')
  );

  override async execute() {
    const { config, database, discord } = this.scripts.application;
    if (config.discord.channels.unansweredTickets === null) return;
    const tickets: Ticket[] = [];
    for (const ticket of database.getTickets({
      closed: false,
      hasMessageFromSupport: false,
      sort: 'OpeningTimestamp',
      sortDirection: 'ASC'
    })) {
      try {
        if (await this.hasSupportInHistory(ticket)) continue;
        tickets.push(ticket);
      } catch (error) {
        tickets.push(ticket);
        this.scripts.application.logError(toError(error), [
          { name: 'Script Id', value: this.metadata.id, format: 'Block' },
          { name: 'Ticket Id', value: ticket.id, format: 'Block' }
        ]);
      }
    }

    let description = '';
    for (const [index, ticket] of tickets.entries()) {
      const opened = Math.floor(ticket.openingTimestamp / 1000);
      const panelName = database.getPanel(ticket.panelId)?.name ?? 'Unknown panel';
      const line = `- <#${ticket.threadId}> - ${panelName} - opened <t:${opened}:R>\n`;
      const more = `...and ${tickets.length - index} more`;
      if (description.length + line.length + more.length > EmbedHelper.embedDescriptionLimit) {
        description += more;
        break;
      }
      description += line;
    }

    const embed = new EmbedHelper()
      .setTitle(`Tickets With No Staff Response (${tickets.length})`)
      .setColor(tickets.length === 0 ? 'Green' : 'Yellow')
      .setDescription(description || 'Every open ticket has a staff response.');

    const channel = await discord.getChannel('unansweredTickets');
    const messages = await channel.messages.fetch({ limit: 10 });
    const existing = messages.find(
      (message) =>
        message.author.id === channel.client.user.id &&
        message.embeds[0]?.title?.startsWith('Tickets With No Staff Response')
    );
    if (existing) await existing.edit({ content: '', embeds: [embed] });
    else await channel.send({ embeds: [embed] });
  }

  private async hasSupportInHistory(ticket: Ticket): Promise<boolean> {
    if (this.checkedHistory.has(ticket.id)) return false;
    const thread = await ticket.getThread();
    const messages = await thread.messages.fetch({ limit: 100 });
    for (const message of messages.values()) {
      if (message.author.bot || message.system || message.author.id === ticket.owner) continue;
      const member = await thread.guild.members.fetch(message.author.id).catch(() => null);
      if (!(await ticket.isStaffMember(member))) continue;
      const current = this.scripts.application.database.getTicket(ticket.id);
      if (current) this.scripts.application.database.updateTicket({ ...current.toJSON(), hasMessageFromSupport: 1 });
      return true;
    }
    this.checkedHistory.add(ticket.id);
    return false;
  }
}

export default ListUnansweredTicketsScript;
