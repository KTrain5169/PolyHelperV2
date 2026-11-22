import BasicInteractionMetadata from '../../private/interactions/basic/BasicInteractionMetadata.ts';
import DiscordButton from '../../private/interactions/DiscordButton.ts';
import { InteractionPermission, InteractionResponse, type InteractionWithGuild } from '../../../types/discord.ts';
import type { ButtonInteraction } from 'discord.js';

class ViewDataButton extends DiscordButton {
  override readonly metadata = new BasicInteractionMetadata('viewData')
    .setResponse(InteractionResponse.Ephemeral)
    .setPermission(InteractionPermission.Support);

  override async execute(interaction: InteractionWithGuild<ButtonInteraction>) {
    await interaction.followUp(await this.getDatabaseData(interaction).toMessageData());
  }
}

export default ViewDataButton;
