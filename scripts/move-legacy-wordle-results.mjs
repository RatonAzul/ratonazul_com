import jwt from 'jsonwebtoken';
import postgres from 'postgres';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--clear-source')) {
    throw new Error('Usage: node --env-file=.env scripts/move-legacy-wordle-results.mjs [--clear-source]');
}
const clearSource = args.includes('--clear-source');
const { DATABASE_URL, RATONAZUL_COM_API_URL, PRIVATE_RATONAZUL_COM_API_JWT_SECRET } = process.env;
if (!DATABASE_URL || !RATONAZUL_COM_API_URL || !PRIVATE_RATONAZUL_COM_API_JWT_SECRET) {
    throw new Error('Set the website database URL, games API URL, and games API JWT secret.');
}

const db = postgres(DATABASE_URL);
const endpoint = RATONAZUL_COM_API_URL.replace(/\/$/, '') + '/v1/legacy-spanish-wordles';
const fields = ['id', 'day', 'date', 'board', 'score', 'legacy_user_id', 'submitted_at'];

async function request(path, input) {
    const token = jwt.sign({ userId: 'legacy-wordle-transfer', importLegacyWordles: true }, PRIVATE_RATONAZUL_COM_API_JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '5m' });
    const response = await fetch(endpoint + path, {
        method: input ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: input ? JSON.stringify(input) : undefined,
        signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error(`Games API returned HTTP ${response.status}. Source records were retained.`);
    return response.json();
}

try {
    await db.begin(async tx => {
        const [source] = await tx`select to_regclass('public.legacy_wordle_result') is not null as present`;
        if (!source.present) {
            console.log('The website archive table has already been removed.');
            return;
        }
        await tx`lock table legacy_wordle_result in share row exclusive mode`;
        const records = await tx`select id, day, date::text, board, score, legacy_user_id, submitted_at::text
            from legacy_wordle_result order by id`;
        if (records.length === 0) {
            console.log('The website archive table is empty.');
            return;
        }
        for (let start = 0; start < records.length; start += 1000) {
            await request('', records.slice(start, start + 1000));
        }

        const destination = new Map();
        for (let offset = 0; ; offset += 1000) {
            const page = await request(`?limit=1000&offset=${offset}`);
            for (const record of page) destination.set(record.id, record);
            if (page.length < 1000) break;
        }
        for (const record of records) {
            const copy = destination.get(record.id);
            if (!copy || fields.some(field => copy[field] !== record[field])) {
                throw new Error(`Legacy result ${record.id} differs in the games API. Source records were retained.`);
            }
        }
        if (clearSource) await tx`delete from legacy_wordle_result`;
        console.log(`Verified ${records.length} result(s) in the games API. Website copy ${clearSource ? 'cleared' : 'retained'}.`);
    });
} finally {
    await db.end();
}
