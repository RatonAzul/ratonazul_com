import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleUser } from '$lib/server/db/schema';

import { parseCsv } from './csv';

export function parseLegacyUsers(csv: string) {
    const rows = parseCsv(csv);
    const [header, ...records] = rows;
    const [idColumn, nameColumn, emailColumn] = ['id', 'username', 'email'].map(name => header?.indexOf(name) ?? -1);
    if (header?.length !== 3 || [idColumn, nameColumn, emailColumn].includes(-1)) {
        throw new Error('The CSV must contain exactly id, username, and email columns.');
    }
    if (!records.length || records.length > 5000) throw new Error('The CSV must contain between 1 and 5,000 users.');

    const ids = new Set<number>();
    return records.map((columns, index) => {
        const rawId = columns[idColumn] ?? '';
        const id = Number(rawId);
        const username = columns[nameColumn];
        const email = columns[emailColumn]?.toLowerCase();
        if (columns.length !== 3 || !/^[1-9]\d*$/.test(rawId) || id > 2_147_483_647 ||
            !username || username.length > 255 || !email || email.length > 320 || !/^[^\s@]+@[^\s@]+$/.test(email)) {
            throw new Error(`Invalid legacy user at CSV row ${index + 2}.`);
        }
        if (ids.has(id)) throw new Error(`Duplicate legacy ID ${id} in the CSV.`);
        ids.add(id);
        return { id, username, email };
    });
}

export async function importLegacyUsers(records: ReturnType<typeof parseLegacyUsers>, commit: boolean) {
    const ids = records.map(record => record.id);
    return db.transaction(async tx => {
        const inserted = commit ? await tx.insert(legacyWordleUser).values(records).onConflictDoNothing()
            .returning({ id: legacyWordleUser.id }) : [];
        const insertedIds = new Set(inserted.map(record => record.id));
        const current = await tx.select().from(legacyWordleUser).where(inArray(legacyWordleUser.id, ids));
        const byId = new Map(current.map(record => [record.id, record]));
        let incoming = 0;
        let existing = 0;
        const conflicts: number[] = [];
        for (const record of records) {
            if (insertedIds.has(record.id)) continue;
            const saved = byId.get(record.id);
            if (!saved) incoming++;
            else if (saved.username === record.username && saved.email === record.email) existing++;
            else conflicts.push(record.id);
        }
        return { incoming, existing, conflicts, inserted: inserted.length };
    });
}
