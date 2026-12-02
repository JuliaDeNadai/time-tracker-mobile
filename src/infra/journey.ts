import { formatCurrency } from '@/utils/time';
import { StartTimeEntryParameters, TimeEntry } from './models';
import { JourneyNotification } from './notifications/journey-notification';
import { TimeEntriesRepository } from './repositories/time-entries.repository';
import { ActiveEntry, ActiveEntryStorage } from './storage/active-entry';

const timeEntriesRepository = new TimeEntriesRepository();

export function journeySummary(finished: TimeEntry, showValues: boolean): string {
  const summary = `Total: ${finished.total_hours ?? '00:00'} horas`;
  return showValues ? `${summary}\nValor: ${formatCurrency(finished.total_amount ?? null)}` : summary;
}

/** Inicia/encerra a jornada mantendo API, armazenamento local e notificação em sincronia. */
export const Journey = {
  async start(params: StartTimeEntryParameters, names: { companyName: string }): Promise<ActiveEntry> {
    const entry = await timeEntriesRepository.start(params);
    const active: ActiveEntry = { id: entry._id, ...names, startedAt: new Date().toISOString() };
    await ActiveEntryStorage.save(active);
    await JourneyNotification.show(active);
    return active;
  },

  async stop(id: string, params: { services: string[], details?: string }): Promise<TimeEntry> {
    const finished = await timeEntriesRepository.stop(id, params);
    await ActiveEntryStorage.remove();
    await JourneyNotification.dismiss();
    return finished;
  },
};
