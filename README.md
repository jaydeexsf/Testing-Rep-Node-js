# CSV Comparator for Google Sheets and HubSpot

This script compares a CSV file from Google Sheets with a CSV export from HubSpot Companies and identifies matching records based on company name, website, and country.

## Setup

1. Place your Google Sheets export as `google_sheet.csv` in this folder
2. Place your HubSpot Companies export as `hubspot_companies.csv` in this folder

## Required CSV Formats

### Google Sheets CSV should have these columns:
- `name` or `agent` - Company name
- `website` - Company website
- `country` - Company country

### HubSpot CSV should have these columns:
- `name` - Company name
- `website` - Company website
- `country` - Company country
- `hs_object_id` - HubSpot company ID

## How to Run

1. Open a terminal in this folder
2. Run: `node csvComparator.js`
3. Check the `matching_companies.csv` file for results

## Output

The script will create a file called `matching_companies.csv` with these columns:
- `Google Sheet Row` - The row number from your Google Sheet (starting from 2, since row 1 is header)
- `Company Name` - The company name from HubSpot
- `HubSpot ID` - The hs_object_id from HubSpot
