import Papa from 'papaparse';

const SHEET_ID = '14UXdqLJ1BDRBNxrLMoMvOAXsSmQF-yhwWlaK3gBlR2k';

const fetchSheet = async (sheetName) => {
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${sheetName}&headers=1&tq=&t=${Date.now()}`;
    try {
        const res = await fetch(url);
        const text = await res.text();
        // The response comes as: /*O_o*/ google.visualization.Query.setResponse({...});
        // We need to strip the wrapping text to get the JSON.
        const jsonText = text.substring(47).slice(0, -2);
        const json = JSON.parse(jsonText);

        // Extract headers and rows
        const cols = json.table.cols.map(col => col.label);
        const rows = json.table.rows.map(row => {
            const rowData = {};
            row.c.forEach((cell, i) => {
                if (cols[i]) {
                    // Check if cell is null
                    const val = cell ? (cell.v !== null ? cell.v : '') : '';
                    rowData[cols[i]] = val;
                }
            });
            return rowData;
        });
        return rows;
    } catch (error) {
        console.error(`Error fetching sheet ${sheetName}:`, error);
        return [];
    }
};

// Helper to convert Google Drive share links to direct images
const transformGoogleDriveUrl = (url) => {
    if (!url) return '';
    try {
        if (url.includes('drive.google.com')) {
            // Extract ID from /d/ID/view or id=ID
            const idMatch = url.match(/\/d\/([^/]+)/) || url.match(/id=([^&]+)/);
            if (idMatch && idMatch[1]) {
                const newUrl = `https://drive.google.com/uc?export=view&id=${idMatch[1]}`;
                console.log(`Converted Drive URL: ${url} -> ${newUrl}`);
                return newUrl;
            }
        }
    } catch (e) {
        console.error('Error parsing image URL:', e);
    }
    return url;
};

export const fetchMenuData = async () => {
    try {
        const [settingsRows, categoryRows, itemRows, addonRows] = await Promise.all([
            fetchSheet('Settings'),
            fetchSheet('Categories'),
            fetchSheet('Items'),
            fetchSheet('Addons')
        ]);

        const settings = {};
        settingsRows.forEach(row => {
            if (row.KEY) {
                const key = String(row.KEY).trim();
                let val = String(row.VALUE);

                // If this is the Banner Image, fix the URL
                if (key === 'BANNER_IMAGE') {
                    val = transformGoogleDriveUrl(val);
                }

                settings[key] = val;
            }
        });
        console.log('Fetched Settings:', settings);

        const categories = [];
        const categoryMap = new Map();

        // sort categories by ORDER if available
        categoryRows.sort((a, b) => (a.ORDER || 99) - (b.ORDER || 99));

        categoryRows.forEach(row => {
            if (!row.ID) return;
            const cat = {
                id: row.ID,
                name: row.NAME,
                description: row.DESCRIPTION,
                items: [],
                addons: []
            };
            categories.push(cat);
            categoryMap.set(row.ID, cat);
        });

        // 1. Process Addons first to attach to categories
        addonRows.forEach(row => {
            if (String(row.AVAILABLE).toUpperCase() !== 'TRUE') return;
            const cat = categoryMap.get(row.CATEGORY_ID);
            if (cat) {
                cat.addons.push({
                    name: row.NAME,
                    price: Number(row.PRICE) || 0
                });
            }
        });

        // 2. Process Items
        itemRows.forEach(row => {
            if (String(row.AVAILABLE).toUpperCase() !== 'TRUE') return;
            const cat = categoryMap.get(row.CATEGORY_ID);
            if (cat) {
                cat.items.push({
                    id: row.ID, // Good to have just in case
                    name: row.NAME,
                    description: row.DESCRIPTION,
                    price: Number(row.PRICE) || 0,
                    image: transformGoogleDriveUrl(row.IMAGE_URL)
                });
            }
        });

        return { settings, categories };

    } catch (error) {
        console.error("Critical error fetching menu:", error);
        return null; // Or throw
    }
};
