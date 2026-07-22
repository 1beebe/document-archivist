/**
 * Phase 1: Save attachments from labeled Gmail messages into Drive.
 * - PDFs -> Drive folder, renamed <SUBJECT>_PDF.pdf, URL written to sheet
 * - Images (folder photos) -> photo folder, renamed <SUBJECT>_PHOTO.jpg,
 *   row upserted with type "Folder photo" + email body as capture note
 * - Upserts by document_id, so it works whether this runs before or
 *   after the MindStudio agent writes the metadata row.
 */

const CONFIG = {
  INGEST_LABEL_NAME: "Phase1_Ingest",
  ARCHIVED_LABEL_NAME: "Phase1_Archived",
  DRIVE_FOLDER_ID: "YOUR_DRIVE_FOLDER_ID",
  PHOTO_FOLDER_ID: "",          // <-- optional: separate "Folder Photos" folder; blank = same folder
  SHEET_ID: "YOUR_SHEET_ID",
  TAB_NAME: "Sheet1",           // <-- set to your tab's actual name
  FILE_SUFFIX: "_PDF",
  PHOTO_SUFFIX: "_PHOTO",
  MAX_THREADS_PER_RUN: 50,
};

function saveIngestedPdfsToDrive() {
  const ingestLabel = getOrCreateLabel_(CONFIG.INGEST_LABEL_NAME);
  const archivedLabel = getOrCreateLabel_(CONFIG.ARCHIVED_LABEL_NAME);
  const folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
  const photoFolder = CONFIG.PHOTO_FOLDER_ID
    ? DriveApp.getFolderById(CONFIG.PHOTO_FOLDER_ID) : folder;

  const threads = ingestLabel.getThreads(0, CONFIG.MAX_THREADS_PER_RUN);
  if (!threads.length) { console.log("No threads to process."); return; }

  let savedCount = 0, skippedCount = 0;

  for (const thread of threads) {
    const messages = thread.getMessages();
    const subjectRaw = (messages[0].getSubject() || "").trim();
    const subject = sanitizeForFilename_(subjectRaw) || "UNNAMED";
    const bodyNote = (messages[0].getPlainBody() || "").trim().slice(0, 500);

    const pdfs = [], images = [];
    for (const msg of messages) {
      for (const att of msg.getAttachments({ includeInlineImages: false })) {
        const name = (att.getName() || "").toLowerCase();
        const mime = (att.getContentType() || "").toLowerCase();
        if (mime === "application/pdf" || name.endsWith(".pdf")) pdfs.push(att);
        else if (mime.startsWith("image/")) images.push(att);
      }
    }

    if (!pdfs.length && !images.length) {
      console.log(`No attachments for "${subjectRaw}". Archiving.`);
      skippedCount++;
      thread.removeLabel(ingestLabel); thread.addLabel(archivedLabel);
      continue;
    }

    // ---- PDFs: save + record original_url on the document's row ----
    const pdfUrls = [];
    pdfs.forEach((att, i) => {
      const filename = pdfs.length === 1
        ? `${subject}${CONFIG.FILE_SUFFIX}.pdf`
        : `${subject}${CONFIG.FILE_SUFFIX}_${i + 1}.pdf`;
      if (fileExistsInFolder_(folder, filename)) {
        console.log(`Exists, skipping: ${filename}`); skippedCount++; return;
      }
      const f = folder.createFile(att.copyBlob()).setName(filename);
      pdfUrls.push(f.getUrl());
      savedCount++;
      console.log(`Saved: ${filename}`);
    });
    if (pdfUrls.length) {
      upsertRowByDocId_(subject, { original_url: pdfUrls.join(" | ") });
    }

    // ---- Images: save as folder photos + append/update their own row ----
    const photoUrls = [];
    images.forEach((att, i) => {
      const ext = (att.getName().match(/\.\w+$/) || [".jpg"])[0];
      const filename = images.length === 1
        ? `${subject}${CONFIG.PHOTO_SUFFIX}${ext}`
        : `${subject}${CONFIG.PHOTO_SUFFIX}_${i + 1}${ext}`;
      if (fileExistsInFolder_(photoFolder, filename)) {
        console.log(`Exists, skipping: ${filename}`); skippedCount++; return;
      }
      const f = photoFolder.createFile(att.copyBlob()).setName(filename);
      photoUrls.push(f.getUrl());
      savedCount++;
      console.log(`Saved photo: ${filename}`);
    });
    if (photoUrls.length) {
      upsertRowByDocId_(subject, {
        document_type: "Folder photo",
        notes: bodyNote,                    // your "folder: ..." line lands here
        original_url: photoUrls.join(" | "),
      });
    }

    thread.removeLabel(ingestLabel); thread.addLabel(archivedLabel);
  }

  console.log(`Done. Saved ${savedCount}, skipped ${skippedCount}.`);
}

// --- Sheet upsert: finds row by document_id (col A), creates row and/or
// --- columns if missing. Same logic as the webhook's updateRowByDocId.
function upsertRowByDocId_(docId, values) {
  const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName(CONFIG.TAB_NAME);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().flat();
  let row = ids.findIndex(v => String(v).trim() === String(docId).trim()) + 1;
  if (row < 2) {                       // row doesn't exist yet -> create it
    sheet.appendRow([docId]);
    row = sheet.getLastRow();
  }
  for (const [colName, value] of Object.entries(values)) {
    let col = headers.indexOf(colName) + 1;
    if (col === 0) {                   // column doesn't exist yet -> create it
      col = headers.length + 1;
      sheet.getRange(1, col).setValue(colName);
      headers.push(colName);
    }
    sheet.getRange(row, col).setValue(value);
  }
}

// --- Helpers (unchanged) ---
function getOrCreateLabel_(labelName) {
  return GmailApp.getUserLabelByName(labelName) || GmailApp.createLabel(labelName);
}
function sanitizeForFilename_(text) {
  return text.replace(/[\/\\:*?"<>|#%~]/g, "").replace(/\s+/g, " ").trim();
}
function fileExistsInFolder_(folder, filename) {
  return folder.getFilesByName(filename).hasNext();
}
