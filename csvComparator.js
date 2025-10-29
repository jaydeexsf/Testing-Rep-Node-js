const fs = require('fs');
const csv = require('csv-parser');
const { parse } = require('csv-parse');

// Configuration
const GOOGLE_CSV_PATH = 'google_sheet.csv';  // Update with your Google Sheet CSV path
const HUBSPOT_CSV_PATH = 'hubspot_companies.csv';  // Update with your HubSpot export path
const OUTPUT_JSON = 'matching_companies.json';

async function readCSV(filePath) {
    return new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => resolve(results))
            .on('error', reject);
    });
}

function normalizeString(str) {
    return str ? str.toString().trim().toLowerCase() : '';
}

async function findMatchingCompanies() {
    try {
        console.log('Reading CSV files...');
        const [googleData, hubspotData] = await Promise.all([
            readCSV(GOOGLE_CSV_PATH),
            readCSV(HUBSPOT_CSV_PATH)
        ]);

        const totalRowsToProcess = Math.min(749, googleData.length - 1); // 749 rows (2-750)
        console.log(`Processing rows 2-${totalRowsToProcess + 1} (${totalRowsToProcess} rows) from Google Sheet against ${hubspotData.length} HubSpot companies...`);

        const matches = [];
        
        // Process only rows 2-750 (1-based index, so array indices 1-749)
        const startRow = 1; // 0-based index for row 2 (header is row 0)
        const endRow = Math.min(750, googleData.length); // Don't go beyond array bounds
        
        for (let i = startRow; i < endRow; i++) {
            const googleRow = googleData[i];
            const googleName = normalizeString(googleRow.name || googleRow.agent);
            const googleWebsite = normalizeString(googleRow.website);
            const googleCountry = normalizeString(googleRow.country);

            // Find matching company in HubSpot data
            const match = hubspotData.find(hsCompany => {
                const hsName = normalizeString(hsCompany.name || '');
                const hsWebsite = normalizeString(hsCompany.website || '');
                const hsCountry = normalizeString(hsCompany.country || '');

                return googleName === hsName && 
                       googleWebsite && hsWebsite && googleWebsite === hsWebsite &&
                       googleCountry && hsCountry && googleCountry === hsCountry;
            });

            if (match && match.hs_object_id) {
                matches.push({
                    google_row: i + 1, // +1 because array is 0-based but we want 1-based row numbers
                    company_name: match.name,
                    hs_object_id: match.hs_object_id
                });
            }
        }

        // Create output JSON
        const outputData = matches.map(match => ({
            google_sheet_row: match.google_row,
            company_name: match.company_name,
            hubspot_id: match.hs_object_id,
            matched_on: {
                name: true,
                website: true,
                country: true
            }
        }));

        fs.writeFileSync(OUTPUT_JSON, JSON.stringify(outputData, null, 2));
        console.log(`\n✅ Matching complete! Found ${matches.length} matches.`);
        console.log(`Results saved to: ${OUTPUT_JSON}`);

    } catch (error) {
        console.error('Error processing files:', error);
    }
}

findMatchingCompanies();
