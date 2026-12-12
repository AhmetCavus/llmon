## Decisions

1. **Pages on a note, not a new kind.** Label, text, tags, links, Focus and filters work unchanged, and a later text step fills the note's `text`.
2. **The browser converts everything to JPEG**, at most 2200 px on the long edge and 2 MB. Drawing to a canvas drops the photo's metadata. One stored format keeps the server free of image and PDF libraries; the server checks the JPEG signature and the size.
3. **A file that does not fit is refused as a whole** with its reason (too many pages, unreadable, not supported). Nothing is cut silently.
4. **HEIC** is decoded only where the browser can (Safari). iPhones hand over a JPEG because the file picker asks for one. Elsewhere a message asks for JPEG, PNG or PDF.
5. **Own collection, one record per page, as binary.** Lists read only id and size. Pages travel as base64 in JSON like every other request, because pictures behind a sign-in cannot be plain image addresses; they are shown as `data:` addresses, which the site's policy already allows.
6. **Scanned PDFs** often use JBIG2 or JPEG 2000. pdf.js decodes them only with its extra files; without them such a page is silently blank. A small Vite plugin serves and emits them under `assets/pdfjs-<version>/`.
7. **Saving.** In the dialog the note is stored first, then removed and new pages one by one; a failing page stays in the dialog for another try. In Focus a page is stored as soon as it is added, as notes are.

## Limits

20 pages per note, 2 MB per page, 250 MB per learner.
