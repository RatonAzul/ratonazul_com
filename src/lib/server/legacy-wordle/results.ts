import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleResult, legacyWordleUser } from '$lib/server/db/schema';
import { puzzleDay, validDate } from '$lib/utils/games';
import { parseCsv } from './csv';

const anchorDate = '2026-11-14';
const anchorDay = puzzleDay('la-palabra-del-dia', anchorDate);

export function parseLegacyResults(csv: string) {
    const [header, ...records] = parseCsv(csv);
    const columns = ['id', 'day', 'board', 'score', 'user_id', 'created_at'];
    const indices = columns.map(name => header?.indexOf(name) ?? -1);
    if (header?.length !== columns.length || indices.includes(-1)) {
        throw new Error(`The CSV must contain exactly these columns: ${columns.join(', ')}.`);
    }
    if (!records.length || records.length > 5000) throw new Error('The CSV must contain between 1 and 5,000 results.');

    const ids = new Set<number>();
    return records.map((row, index) => {
        const [rawId, rawDay, board, rawScore, rawUserId, submittedAt] = indices.map(column => row[column] ?? '');
        const [id, day, legacyUserId] = [rawId, rawDay, rawUserId].map(Number);
        const invalidId = [rawId, rawDay, rawUserId].some(value => !/^[1-9]\d*$/.test(value) || Number(value) > 2_147_483_647);
        const puzzleDate = new Date(Date.parse(anchorDate) + (day - anchorDay) * 86_400_000);
        if (row.length !== columns.length || invalidId || !/^(?:[xvo]{5}){1,6}$/.test(board) || !/^[1-6X]$/.test(rawScore) ||
            (rawScore !== 'X' && board.length !== Number(rawScore) * 5) ||
            !Number.isFinite(puzzleDate.getTime()) || puzzleDate.getUTCFullYear() > 9999 ||
            !/^\d{4}-\d\d-\d\d[ T](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?$/.test(submittedAt) ||
            !validDate(submittedAt.slice(0, 10))) {
            throw new Error(`Invalid legacy result at CSV row ${index + 2}.`);
        }
        if (ids.has(id)) throw new Error(`Duplicate legacy result ID ${id} in the CSV.`);
        ids.add(id);
        return {
            id, day, date: puzzleDate.toISOString().slice(0, 10),
            board: board.replaceAll('v', 'i'),
            score: rawScore === 'X' || !board.endsWith('ooooo') ? 7 : Number(rawScore),
            legacyUserId, submittedAt: submittedAt.replace('T', ' ')
        };
    });
}

export async function importLegacyResults(records: ReturnType<typeof parseLegacyResults>, commit: boolean) {
    return db.transaction(async tx => {
        const userIds = [...new Set(records.map(record => record.legacyUserId))];
        const users = await tx.select({ id: legacyWordleUser.id }).from(legacyWordleUser).where(inArray(legacyWordleUser.id, userIds));
        const known = new Set(users.map(user => user.id));
        const missingUsers = userIds.filter(id => !known.has(id));
        const eligible = records.filter(record => known.has(record.legacyUserId));
        const inserted = commit && !missingUsers.length ? await tx.insert(legacyWordleResult).values(eligible).onConflictDoNothing()
            .returning({ id: legacyWordleResult.id }) : [];
        const insertedIds = new Set(inserted.map(record => record.id));
        const current = eligible.length ? await tx.select().from(legacyWordleResult)
            .where(inArray(legacyWordleResult.id, eligible.map(record => record.id))) : [];
        const byId = new Map(current.map(record => [record.id, record]));
        let incoming = 0;
        let existing = 0;
        const conflicts: number[] = [];
        for (const record of eligible) {
            if (insertedIds.has(record.id)) continue;
            const saved = byId.get(record.id);
            if (!saved) incoming++;
            else if (saved.day === record.day && saved.date === record.date && saved.board === record.board && saved.score === record.score &&
                saved.legacyUserId === record.legacyUserId && saved.submittedAt.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1') ===
                    record.submittedAt.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1')) existing++;
            else conflicts.push(record.id);
        }
        return { incoming, existing, conflicts, inserted: inserted.length, missingUsers };
    });
}
