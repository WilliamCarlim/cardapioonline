
import Papa from 'papaparse';

// Polyfill fetch if not available (Node < 18) - but usually it is. 
// If it fails I will know.
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGkOz_oeoaXZ6oTjoYM3b0K_3UVL5N8jk1kbhi0W_opnrjbY6ZO7WjkQCn2P0O8RuvaS7he8FauTXu/pub?output=csv&gid=0&cache=' + Date.now();

const fetchAndParse = async () => {
    console.log("Fetching from:", SHEET_URL);
    try {
        const response = await fetch(SHEET_URL);
        const csvText = await response.text();
        console.log("--- Raw CSV Start ---");
        console.log(csvText.substring(0, 500)); // Print first 500 chars
        console.log("--- Raw CSV End ---");

        const { data, errors } = Papa.parse(csvText, { header: true });

        if (errors.length > 0) {
            console.log("Papa Parse Errors:", errors);
        }

        console.log("--- First Parsed Row ---");
        console.log(data[0]);

        // Replicate logic from api.js
        console.log("--- Logic Simulation ---");
        const categories = [];
        data.forEach((row, i) => {
            // Debug specific rows
            if (i < 5) console.log(`Row ${i}: SECTION='${row.SECTION}', AVAILABLE='${row.AVAILABLE}'`);

            if (row.SECTION === 'CATEGORY' && row.AVAILABLE === 'TRUE') {
                categories.push(row);
            }
        });
        console.log("Categories found:", categories.length);

    } catch (e) {
        console.error("Fetch error:", e);
    }
};

fetchAndParse();
