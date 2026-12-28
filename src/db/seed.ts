import { db, type VishalFitDB } from './database';
import { SEED_ALTERNATIVES, SEED_EXERCISES } from '../data/exercises';
import {
  SEED_EQUIPMENT,
  SEED_HABITS,
  SEED_PROFILE,
  SEED_PROGRAMME,
  SEED_PROGRAMME_WEEKS,
  SEED_REMINDERS,
  SEED_SETTINGS,
  SEED_TEMPLATES,
} from '../data/seedData';

const DEFAULT_EQ_PROFILE_ID = 'eq-prof-hype-45';

export async function seedDatabaseIfEmpty(targetDb: VishalFitDB = db): Promise<void> {
  const existingProfiles = await targetDb.userProfiles.count();
  if (existingProfiles > 0) return;

  const now = new Date().toISOString();
  await targetDb.transaction(
    'rw',
    [
      targetDb.userProfiles,
      targetDb.userSettings,
      targetDb.equipmentProfiles,
      targetDb.equipment,
      targetDb.exercises,
      targetDb.exerciseAlternatives,
      targetDb.programmes,
      targetDb.programmeWeeks,
      targetDb.workoutTemplates,
      targetDb.dailyHabits,
      targetDb.reminderSettings,
    ],
    async () => {
      await targetDb.userProfiles.put(SEED_PROFILE);
      await targetDb.userSettings.put({
        ...SEED_SETTINGS,
        activeEquipmentProfileId: DEFAULT_EQ_PROFILE_ID,
      });
      await targetDb.equipmentProfiles.put({
        id: DEFAULT_EQ_PROFILE_ID,
        name: 'Hype The Gym, Sector 45',
        location: 'Sector 45, Gurugram, India',
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      });
      await targetDb.equipment.bulkPut(
        SEED_EQUIPMENT.map((eq) => ({ ...eq, profileId: DEFAULT_EQ_PROFILE_ID }))
      );
      await targetDb.exercises.bulkPut(SEED_EXERCISES);
      await targetDb.exerciseAlternatives.bulkPut(SEED_ALTERNATIVES);
      await targetDb.programmes.put(SEED_PROGRAMME);
      await targetDb.programmeWeeks.bulkPut(SEED_PROGRAMME_WEEKS);
      await targetDb.workoutTemplates.bulkPut(SEED_TEMPLATES);
      await targetDb.dailyHabits.bulkPut(SEED_HABITS);
      await targetDb.reminderSettings.put(SEED_REMINDERS);
    }
  );
}
