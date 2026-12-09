import Dexie, { type Table } from 'dexie';
import type { Proposal } from '../domain/proposal';
import type {
  CalendarEvent, Category, DayLimit, FixedSchedule, Goal, PlanBlock, Task, UserProfile,
} from '../domain/types';

/** Base de datos local (IndexedDB). Para migrar: añadir `this.version(n+1)`. */
export class PlannerDB extends Dexie {
  profile!: Table<UserProfile, string>;
  categories!: Table<Category, string>;
  fixedSchedules!: Table<FixedSchedule, string>;
  goals!: Table<Goal, string>;
  tasks!: Table<Task, string>;
  events!: Table<CalendarEvent, string>;
  planBlocks!: Table<PlanBlock, string>;
  proposals!: Table<Proposal, string>;
  limits!: Table<DayLimit, string>;

  constructor(name = 'planificador') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      categories: 'id, kind',
      fixedSchedules: 'id, categoryId',
      goals: 'id, categoryId, active',
      tasks: 'id, status, priority, deadline, categoryId',
      events: 'id, date',
      planBlocks: 'id, date, [date+start], refId',
    });
    this.version(2).stores({ proposals: 'id, status, createdAt' });
    this.version(3).stores({ limits: 'id, date' });
  }
}

export const db = new PlannerDB();
