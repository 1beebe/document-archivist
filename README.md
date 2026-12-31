
# Document Processing & Archival Agent (Archive Intelligence)

A two-part pipeline that turns emailed documents into a clean, indexed archive: a background Google Apps Script handles file logistics (renaming, filing, and email labeling), and a MindStudio AI agent cleans up OCR text and organizes documents with structured metadata.

## Summary
<p align="left">
  <img src="assets/archivist%20promo.gif" width="450" alt="Archivist promo demo" />
</p>


## Rationale

Managing document archives often involves tedious manual work:
- Extracting text from scanned documents
- Cleaning up OCR artifacts and formatting issues
- Creating searchable document versions
- Maintaining consistent metadata
- Building a searchable index of documents

This agent automates the entire workflow, transforming unstructured documents into a well-organized digital archive with minimal human intervention.

## Features & Technology Stack

### Features
- **Email-triggered processing**: Send documents via email and they're automatically processed
- **Background file logistics**: A Google Apps Script renames attachments to the archive's naming convention, files them in Google Drive, and re-labels each email when it's done (see [`apps-script/`](apps-script/))
- **Photo capture**: Emailed photos are filed as "Folder photo" records, with the email body saved as a capture note
- **OCR cleanup**: Removes artifacts, fixes line breaks, and improves text quality
- **Clean text + original scan**: Creates a cleaned Google Doc for each document; the original PDF scan filed in Drive serves as the raw reference
- **Intelligent metadata extraction**: Automatically identifies document type, author, date, source, etc.
- **Centralized tracking**: Updates a Google Sheet with document metadata and links — the script and the agent upsert rows by document ID, so they can run in either order

### Technology Stack
- **Google Apps Script** for email ingest, file renaming/filing, and Sheet upserts
- **MindStudio** for workflow orchestration
- **Gemini 3 Flash** for text cleaning and metadata extraction
- **Google Docs API** for document storage
- **Google Sheets API** for metadata indexing
- **JavaScript** custom function for data transformation (vibe-coded in MindStudio)

## Sample Output

When an email with subject "006" and a PDF attachment is processed:

1. **Text Extraction & Cleaning**
   - Extracts raw OCR text from PDF
   - Removes artifacts and improves formatting

2. **Document Creation**
   - Creates "006_CLEAN" with cleaned text
   - The original scanned PDF (saved to Drive as "006_PDF.pdf" by the ingest script) serves as the raw version

3. **Metadata Generation**
   ```json
   [
     {
       "document_id": "006",
       "document_type": "Letter",
       "author_or_speaker": "A. Rivera",
       "date_or_date_range": "March 14, 1962",
       "institution_or_source": "Riverside Historical Society",
       "notes": "Letter regarding the society's annual archive preservation fund and planned acquisitions...",
       "cleanURL": "https://docs.google.com/document/d/..."
     }
   ]
   ```

4. **Metadata Storage**
   - Updates Google Sheet with new entry in CSV format
   - Includes document ID, type, author, date, and document links

## Limitations

- **Document Types**: Text cleanup works on PDFs only; photos are filed but not read
- **Authentication**: Requires Google Workspace integration and permissions
- **Security**: Only processes emails from approved senders
- **Document ID**: Uses email subject as document ID, requiring consistent subject line formatting
- **OCR Quality**: Final output dependent on initial OCR quality in the PDF

## Setup & Usage

1. Deploy the MindStudio agent to your workspace [Remix Link](https://app.mindstudio.ai/agents/archive-intelligence-a1fcd0dc/remix)
2. Configure Live Trigger Email and Google Workspace integration with appropriate permissions
3. Add approved email sender addresses
4. Set up the background ingest script — see [`apps-script/readme.md`](apps-script/readme.md) for the label workflow, naming convention, and trigger setup
5. Send emails with PDF attachments using the document ID as the subject line
6. Access organized documents in Google Drive and view the metadata index in Google Sheets

---

*Built with [MindStudio](https://mindstudio.ai) - AI Agents for the Enterprise*
