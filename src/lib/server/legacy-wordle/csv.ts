export function parseCsv(csv: string) {
    const input = csv.replace(/^\uFEFF/, '').trimEnd();
    const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|$)/y;
    const rows: string[][] = [];
    let row: string[] = [];
    let offset = 0;
    while (offset < input.length) {
        field.lastIndex = offset;
        const match = field.exec(input);
        if (!match) throw new Error(`Invalid CSV at row ${rows.length + 1}.`);
        offset = field.lastIndex;
        row.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
        if (match[3] !== ',') {
            if (row.some(Boolean)) rows.push(row);
            row = [];
        }
    }
    if (row.length) rows.push([...row, '']);

    return rows;
}
