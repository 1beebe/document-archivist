# Phase 1 Ingest Script (Google Apps Script)

This script runs in the background of the archive's Gmail account and handles all the file logistics before (or after — order doesn't matter) the MindStudio agent processes a document.

## What it does

1. **Watches for labeled email.** Any thread labeled `Phase1_Ingest` gets picked up on the next run.
2. **Renames attachments to the archive's naming convention.** The email subject line is the document ID. PDFs become `<SUBJECT>_PDF.pdf`; images become `<SUBJECT>_PHOTO.jpg`. Multiple attachments get numbered suffixes.
3. **Files everything in Google Drive.** PDFs go to the archive folder; images can go to a separate "folder photos" folder if one is configured.
4. **Updates the metadata index.** Each document's Drive URL is written to the shared Google Sheet. Photo rows get typed as `Folder photo`, with the email body saved as a capture note (useful for "folder: ..." context written at scanning time).
5. **Re-tags the email when done.** The `Phase1_Ingest` label is swapped for `Phase1_Archived`, so nothing gets processed twice.

## How it coexists with the MindStudio agent

The script and the MindStudio agent write to the same Google Sheet, keyed by `document_id` (the email subject). The agent appends its metadata row via MindStudio's native Google Sheets block when the email trigger fires; this script **upserts** on its own schedule — if a row for the document already exists, it fills in its columns (like `original_url`); if not, it creates the row. Because the agent's email trigger fires immediately and this script runs on a timer, the agent's row normally lands first and the script fills in the file URLs afterward.

## Setup

1. Create a new Apps Script project at [script.google.com](https://script.google.com) and paste in `code.gs`.
2. Fill in `CONFIG`: your Drive folder ID, Google Sheet ID, and tab name. Optionally a separate photo folder ID.
3. Grant the script Gmail, Drive, and Sheets permissions when prompted on first run.
4. Add a time-driven trigger for `saveIngestedPdfsToDrive` (e.g. every 15 minutes).
5. Label incoming document emails `Phase1_Ingest` (manually or with a Gmail filter on your approved sender addresses).
