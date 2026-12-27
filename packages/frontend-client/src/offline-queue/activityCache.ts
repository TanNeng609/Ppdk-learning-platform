import { AssignedActivityDTO } from '@ppdk/database';
import { openDB } from 'idb';

function database() {
  return openDB('ppdk-activity-cache', 1, {
    upgrade(db) {
      db.createObjectStore('lists');
    },
  });
}

export const activityCache = {
  async save(childId: string, activities: AssignedActivityDTO[]): Promise<void> {
    const db = await database();
    await db.put('lists', activities, childId);
  },
  async read(childId: string): Promise<AssignedActivityDTO[] | undefined> {
    const db = await database();
    return db.get('lists', childId) as Promise<AssignedActivityDTO[] | undefined>;
  },
};
