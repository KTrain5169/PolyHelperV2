import DiscordCommand from '../private/interactions/commands/DiscordCommand.ts';
import DiscordCommandMetadata from '../private/interactions/commands/DiscordCommandMetadata.ts';
import PolyHelperError from '../../private/error.ts';
import { type ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { InteractionPermission, type InteractionWithGuild } from '../../types/discord.ts';
import { SuccessEmbed } from '../private/EmbedHelper.ts';
import { hasRole, isGuildMember } from '../../utils/discordUtils.ts';

class ToggleFurryCommand extends DiscordCommand {
  private roleId: string = '1036366661114134568';
  override readonly metadata = new DiscordCommandMetadata()
    .setName('toggle-furry')
    .setDescription("Toggles someone's furry")
    .addUserOption((option) => option.setName('user').setDescription('user').setRequired(true))
    .setPermission(InteractionPermission.Moderator)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

  override async execute(interaction: InteractionWithGuild<ChatInputCommandInteraction>) {
    const member = interaction.options.getMember('user');
    if (!isGuildMember(member)) throw new PolyHelperError('Could not find that user');

    const has = await hasRole(member, this.roleId);
    if (has) await member.roles.remove(this.roleId);
    else await member.roles.add(this.roleId);

    await interaction.followUp({
      embeds: [
        new SuccessEmbed().setDescription(
          `<@${member.user.id}> has been **${has ? 'removed from' : 'added to'}** furry!`
        )
      ]
    });
  }
}

export default ToggleFurryCommand;
