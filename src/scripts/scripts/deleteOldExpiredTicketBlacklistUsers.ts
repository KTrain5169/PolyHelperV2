import BaseScript from '../private/BaseScript.ts';
import IntervalScriptMetadataSchedule from '../private/metadata/schedule/IntervalScriptMetadataSchedule.ts';
import ScriptMetadata from '../private/metadata/ScriptMetadata.ts';
import ms from 'ms';
import { toError } from '../../utils/miscUtils.ts';

class DeleteOldExpiredTicketBlacklistUsersScript extends BaseScript {
  private readonly expirationThreshold = ms('90d');
  override readonly metadata = new ScriptMetadata('deleteOldExpiredTicketBlacklistUsers').setSchedule(
    new IntervalScriptMetadataSchedule('1h')
  );

  override async execute() {
    const expirationDate = Date.now() - this.expirationThreshold;
    const ticketBlacklistUsers = this.scripts.application.database.getTicketBlacklistUsers({ active: false });
    for (const ticketBlacklistUser of ticketBlacklistUsers) {
      if (ticketBlacklistUser.lastUpdated >= expirationDate) continue;
      try {
        this.scripts.application.database.deleteTicketBlacklistUser(ticketBlacklistUser.id);
      } catch (error) {
        this.scripts.application.logError(toError(error), [
          { name: 'Script Id', value: this.metadata.id, format: 'Block' },
          { name: 'Ticket Blacklist User Id', value: ticketBlacklistUser.id, format: 'Block' }
        ]);
      }
    }
  }
}

export default DeleteOldExpiredTicketBlacklistUsersScript;
