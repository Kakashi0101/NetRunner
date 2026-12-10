import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
export const workspaces = sqliteTable('workspaces', {owner:text('owner').primaryKey(),payload:text('payload').notNull(),version:integer('version').notNull().default(0),updated:text('updated').notNull()});
export const grants = sqliteTable('client_access', {id:text('id').primaryKey(),owner:text('owner').notNull(),clientId:text('client_id').notNull(),email:text('email').notNull()},t=>[uniqueIndex('owner_client').on(t.owner,t.clientId)]);
