// Native fetch in Node 18+

const SHEET_ID = '14UXdqLJ1BDRBNxrLMoMvOAXsSmQF-yhwWlaK3gBlR2k';

const fetchSheet = async (sheetName) => {
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${sheetName}&headers=1`;
    console.log(`Fetching ${sheetName}...`);
    try {
        const res = await fetch(url);
        const text = await res.text();
        // Strip /*O_o*/ ...
        const jsonText = text.substring(47).slice(0, -2);
        const json = JSON.parse(jsonText);

        // Log Columns
        console.log(`--- ${sheetName} Columns ---`);
        const labels = json.table.cols.map(c => c.label);
        console.log(labels);

        // Log First Row Data
        if (json.table.rows.length > 0) {
            console.log(`--- ${sheetName} First Row Raw ---`);
            console.dir(json.table.rows[0], { depth: null });

            // Simulate mapping
            const rowData = {};
            json.table.rows[0].c.forEach((cell, i) => {
                if (labels[i]) rowData[labels[i]] = cell ? (cell.v !== null ? cell.v : '') : '';
            });
            console.log(`--- ${sheetName} First Row Mapped ---`);
            console.log(rowData);
        } else {
            console.log(`--- ${sheetName} IS EMPTY ---`);
        }

    } catch (error) {
        console.error(`Error fetching ${sheetName}:`, error);
    }
};

(async () => {
    await fetchSheet('Settings');
    await fetchSheet('Categories');
    await fetchSheet('Items');
    await fetchSheet('Addons');
})();
