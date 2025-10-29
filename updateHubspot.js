const fs = require('fs');
const csv = require('csv-parser');
const axios = require('axios');

// Configuration
const GOOGLE_CSV_PATH = 'google_sheet.csv';
const MATCHES_JSON = 'matching_companies.json';
const SUCCESS_LOG = 'successful_updates.json';
const FAILED_LOG = 'failed_updates.json';

// HubSpot API Configuration
const HUBSPOT_API_KEY = 'YOUR_HUBSPOT_API_KEY'; // Replace with your HubSpot API key
const HUBSPOT_API_URL = 'https://api.hubapi.com/crm/v3/objects/companies';

async function readGoogleCSV() {
    return new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(GOOGLE_CSV_PATH)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => resolve(results))
            .on('error', reject);
    });
}

async function updateHubspotCompany(companyId, rowData) {
    try {
        const response = await axios.patch(
            `${HUBSPOT_API_URL}/${companyId}`,
            {
                properties: {
                    color_palate: "Blue"
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${HUBSPOT_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        return { success: true, data: response.data };
    } catch (error) {
        return { 
            success: false, 
            error: error.response?.data || error.message,
            companyId,
            rowData
        };
    }
}

async function main() {
    try {
        // Read the matches file
        const matches = JSON.parse(fs.readFileSync(MATCHES_JSON, 'utf8'));
        const googleData = await readGoogleCSV();
        
        const results = {
            successful: [],
            failed: []
        };

        console.log(`Processing ${matches.length} matches...`);

        // Process each match
        for (const match of matches) {
            const googleRow = googleData[match.google_sheet_row - 2]; // -2 because: -1 for 0-based index, -1 because we skipped header
            
            if (!googleRow) {
                console.warn(`No data found for Google Sheet row ${match.google_sheet_row}`);
                continue;
            }

            const updateResult = await updateHubspotCompany(match.hubspot_id, googleRow);
            
            if (updateResult.success) {
                results.successful.push({
                    hubspot_id: match.hubspot_id,
                    company_name: match.company_name,
                    google_sheet_row: match.google_sheet_row,
                    updated_at: new Date().toISOString()
                });
                console.log(`✅ Updated ${match.company_name} (ID: ${match.hubspot_id})`);
            } else {
                results.failed.push({
                    hubspot_id: match.hubspot_id,
                    company_name: match.company_name,
                    google_sheet_row: match.google_sheet_row,
                    error: updateResult.error,
                    timestamp: new Date().toISOString()
                });
                console.error(`❌ Failed to update ${match.company_name} (ID: ${match.hubspot_id}):`, updateResult.error);
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        // Write results to files
        fs.writeFileSync(SUCCESS_LOG, JSON.stringify(results.successful, null, 2));
        fs.writeFileSync(FAILED_LOG, JSON.stringify(results.failed, null, 2));

        console.log(`\n✅ Update complete!`);
        console.log(`✅ ${results.successful.length} companies updated successfully`);
        console.log(`❌ ${results.failed.length} updates failed`);
        console.log(`\nCheck ${SUCCESS_LOG} and ${FAILED_LOG} for details.`);

    } catch (error) {
        console.error('Error in main process:', error);
    }
}

// Run the script
main();
