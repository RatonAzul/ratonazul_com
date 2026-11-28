import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleUser } from '$lib/server/db/schema';
import { gamesRequest, listGames } from '$lib/server/games-api';
import { puzzleDay, validDate } from '$lib/utils/games';
import { parseCsv } from './csv';

const endpoint = 'legacy-spanish-wordles';

export type LegacyResult = {
    id: number;
    day: number;
    date: string;
    board: string;
    score: number;
    legacy_user_id: number;
    submitted_at: string;
};

export function listLegacyResults(actor: string) {
    return listGames<LegacyResult>(endpoint, actor);
}

export function legacyResultDays(records: LegacyResult[]) {
    const players = new Map<string, Set<number>>();
    for (const record of records) {
        const day = players.get(record.date) ?? new Set<number>();
        day.add(record.legacy_user_id);
        players.set(record.date, day);
    }
    return [...players].sort(([a], [b]) => a.localeCompare(b)).map(([date, users]) => ({ date, count: users.size }));
}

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
            legacy_user_id: legacyUserId, submitted_at: submittedAt.replace('T', ' ')
        };
    });
}

export async function importLegacyResults(records: LegacyResult[], commit: boolean, actor: string) {
    const userIds = [...new Set(records.map(record => record.legacy_user_id))];
    const users = await db.select({ id: legacyWordleUser.id }).from(legacyWordleUser).where(inArray(legacyWordleUser.id, userIds));
    const known = new Set(users.map(user => user.id));
    const missingUsers = userIds.filter(id => !known.has(id));
    const eligible = records.filter(record => known.has(record.legacy_user_id));
    const inserted = commit && !missingUsers.length
        ? await gamesRequest<number[]>(endpoint, actor, 'POST', eligible, { importLegacyWordles: true })
        : [];
    const insertedIds = new Set(inserted);
    const byId = new Map((await listLegacyResults(actor)).map(record => [record.id, record]));
    const normalizeTime = (value: string) => value.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
    let incoming = 0;
    let existing = 0;
    const conflicts: number[] = [];
    for (const record of eligible) {
        if (insertedIds.has(record.id)) continue;
        const saved = byId.get(record.id);
        if (!saved) incoming++;
        else if (saved.day === record.day && saved.date === record.date && saved.board === record.board && saved.score === record.score &&
            saved.legacy_user_id === record.legacy_user_id && normalizeTime(saved.submitted_at) === normalizeTime(record.submitted_at)) existing++;
        else conflicts.push(record.id);
    }
    return { incoming, existing, conflicts, inserted: inserted.length, missingUsers };
}
