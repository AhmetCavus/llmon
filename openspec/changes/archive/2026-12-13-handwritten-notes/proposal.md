## Why

Learners write notes by hand, on paper or on a tablet. llmon keeps only typed text, so these notes stay outside their learning.

## What Changes

- A note can hold up to 20 pages: photos (JPEG, PNG, WebP) and the pages of PDF files, added in Materials and in Focus, shown as small pictures and opened large.
- The browser prepares pages before upload: photos are scaled down and lose their metadata, such as the place they were taken; PDF pages become pictures. The original file is not uploaded or kept.
- Pages belong to their note: they are deleted with it and with the account, and they never reach the language model.

Not included: turning handwriting into text. The learner wants it on request, page by page, but today's models (Bonsai, Gemma), the Yappai Host agents and `yappio-ai` 1.1.0 take text only (checked 2026-12-12). It becomes its own change once a model and the agents accept pictures.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `learning-materials`: pages of a note, how they are prepared, shown and protected.

## Impact

- `shared`: page contracts, limits, client, EN/DE copy, privacy text.
- `server`: model `LlmonMaterialPage` (in `OWNED_COLLECTIONS`), page routes below `/materials/:id/pages`.
- `web`: note dialog, Materials list, Focus notes; pdf.js decoders for scanned PDFs in the build.
- The database and its backups grow by up to 250 MB per learner.
