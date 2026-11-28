import { boolean, check, pgEnum, pgTable, primaryKey, serial, integer, text, timestamp, date, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { notificationGroups } from '../../utils/notification-groups';
import { user } from './auth.schema';

export const task = pgTable('task', {
	id: serial('id').primaryKey(),
	title: text('title').notNull(),
	priority: integer('priority').notNull().default(1)
});

export const calendarMember = pgTable('calendar_member', {
	userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' })
});

export *  from './auth.schema';

export const notificationPreference = pgTable('notification_preference', {
	userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
	enabled: boolean('enabled').notNull().default(false),
	lastSeenId: integer('last_seen_id').notNull().default(0)
});

export const pushSubscription = pgTable('push_subscription', {
	endpoint: text('endpoint').primaryKey(),
	userId: text('user_id').notNull().references(() => notificationPreference.userId, { onDelete: 'cascade' }),
	p256dh: text('p256dh').notNull(),
	auth: text('auth').notNull()
});

export const notificationRead = pgTable('notification_read', {
	userId: text('user_id').notNull().references(() => notificationPreference.userId, { onDelete: 'cascade' }),
	notificationId: integer('notification_id').notNull()
}, (table) => [primaryKey({ columns: [table.userId, table.notificationId] })]);

export const notificationGroup = pgEnum('notification_group', notificationGroups);

export const notificationGroupMember = pgTable('notification_group_member', {
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    group: notificationGroup('group_name').notNull()
}, (table) => [primaryKey({ columns: [table.userId, table.group] })]);

export const notificationGroupMute = pgTable('notification_group_mute', {
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    group: notificationGroup('group_name').notNull()
}, (table) => [primaryKey({ columns: [table.userId, table.group] })]);

export const gamePlayers = pgTable('game_players', {
    id: integer('id').primaryKey().default(1),
    firstUserId: text('first_user_id').references(() => user.id, { onDelete: 'set null' }),
    secondUserId: text('second_user_id').references(() => user.id, { onDelete: 'set null' })
}, (table) => [
    check('game_players_single_pair', sql`${table.id} = 1`),
    check('game_players_distinct_users', sql`${table.firstUserId} <> ${table.secondUserId}`)
]);

export const gameOpponent = pgTable('game_opponent', {
    userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
    opponentId: text('opponent_id').notNull().references(() => user.id, { onDelete: 'cascade' })
}, (table) => [
    check('game_opponent_distinct_users', sql`${table.userId} <> ${table.opponentId}`)
]);

export const gamePreference = pgTable('game_preference', {
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    game: text('game').$type<import('../../utils/games').Game>().notNull()
}, (table) => [
    primaryKey({ columns: [table.userId, table.game] }),
    check('game_preference_known_game', sql`${table.game} in ('wordle', 'la-palabra-del-dia', 'isaaconnect')`)
]);
export const legacyWordleUser = pgTable('legacy_wordle_user', {
    id: integer('id').primaryKey(),
    username: text('username').notNull(),
    email: text('email').notNull(),
    linkedUserId: text('linked_user_id').references(() => user.id, { onDelete: 'set null' }),
    linkUpdatedBy: text('link_updated_by').references(() => user.id, { onDelete: 'set null' }),
    linkUpdatedAt: timestamp('link_updated_at', { withTimezone: true })
}, (table) => [check('legacy_wordle_user_positive_id', sql`${table.id} > 0`)]);

export const legacyWordleResult = pgTable('legacy_wordle_result', {
    id: integer('id').primaryKey(),
    day: integer('day').notNull(),
    date: date('date').notNull(),
    board: text('board').notNull(),
    score: integer('score').notNull(),
    legacyUserId: integer('legacy_user_id').notNull().references(() => legacyWordleUser.id),
    submittedAt: timestamp('submitted_at', { mode: 'string', precision: 6 }).notNull()
}, (table) => [
    check('legacy_wordle_result_positive_ids', sql`${table.id} > 0 and ${table.day} > 0`),
    check('legacy_wordle_result_score', sql`${table.score} between 1 and 7`),
    check('legacy_wordle_result_board', sql`${table.board} ~ '^([oix]{5}){1,6}$'`),
    index('legacy_wordle_result_date_idx').on(table.date)
]);
