import DiscordCommand from '../../private/interactions/commands/DiscordCommand.ts';
import DiscordCommandMetadata from '../../private/interactions/commands/DiscordCommandMetadata.ts';
import PolyHelperError from '../../../private/error.ts';
import ms from 'ms';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  PermissionFlagsBits
} from 'discord.js';
import { InteractionResponse, type InteractionWithGuild } from '../../../types/discord.ts';
import type { DatabaseCloseRequest } from '../../../types/database.ts';

class AdminTestersAcceptCommand extends DiscordCommand {
  override readonly metadata = new DiscordCommandMetadata()
    .setName('admin-testers-accept')
    .setDescription('Accept a tester')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setResponse(InteractionResponse.Ephemeral);

  override async execute(interaction: InteractionWithGuild<ChatInputCommandInteraction>) {
    const ticket = this.getTicket(interaction);
    if (ticket.panel.id !== '0e930d60-d3d8-4011-b194-1c3d1e281cc4') {
      throw new PolyHelperError('This is not a beta tester ticket');
    }
    const ticketOwner = await ticket.getOwnerDiscord();
    // Testers
    await ticketOwner.roles.add('1262485117549412487');
    // Testers Ping
    await ticketOwner.roles.add('1569917434238861332');

    const id = crypto.randomUUID();
    const autoClose: NonNullable<DatabaseCloseRequest['autoClose']> = Date.now() + ms('3d');
    const thread = await ticket.getThread();
    const message = await thread.send({
      content: [
        `Hey <@${ticketOwner.user.id}>,`,
        'You have been **accepted** into the Polyfrost Beta Testers team!',
        'You can now see the Beta related channels in your server list.',
        'If you have any questions, please ask them here. Otherwise, please click the Close Ticket button.',
        '',
        `-# Ticket will auto-close on <t:${Math.floor(autoClose / 1000)}:F> (<t:${Math.floor(autoClose / 1000)}:R>)`,
        `-# Accepted by <@${interaction.user.id}>`
      ].join('\n'),
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setLabel('Close Ticket')
            .setCustomId(`closeRequest:accept:${id}`)
            .setStyle(ButtonStyle.Success)
        )
      ]
    });

    this.discord.application.database.insertCloseRequest({
      id,
      ticketId: ticket.id,
      messageId: message.id,
      reason: 'Accepted into the Beta Testers team',
      closer: interaction.user.id,
      autoClose
    });

    await interaction.followUp({ content: 'Accepted' });
  }
}

export default AdminTestersAcceptCommand;
