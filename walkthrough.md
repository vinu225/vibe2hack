# CivicLens AI Triage Integration Walkthrough

I have integrated the Gemini-based AI triage and validation pipeline into the issue submission process.

---

## 🛠️ Work Accomplished

### 1. Generative AI Dependency
* Installed the `@google/generative-ai` package in the [backend/package.json](file:///c:/LATEST/Trash/Civix-main/backend/package.json).

### 2. Database Schema Migration
* Updated [init.js](file:///c:/LATEST/Trash/Civix-main/backend/db/init.js) to automatically initialize the table with `severity`, `summary`, and `gemini_triage_metadata` fields, and add query fallback migrations:
  ```sql
  ALTER TABLE issues ADD COLUMN IF NOT EXISTS severity INTEGER DEFAULT 1;
  ALTER TABLE issues ADD COLUMN IF NOT EXISTS summary TEXT;
  ALTER TABLE issues ADD COLUMN IF NOT EXISTS gemini_triage_metadata JSONB;
  ```

### 3. Gemini Validation Layer in Controller
* Refactored `createIssue` inside [issues.js](file:///c:/LATEST/Trash/Civix-main/backend/controllers/issues.js):
  * **Image Buffer Handling**: Reads the file buffer uploaded by Multer, converts it to base64, and passes it along with the text prompt to `gemini-1.5-flash`.
  * **Spam & Toxicity Flag Rejections**: Evaluates the JSON output. If `is_spam` OR `is_toxic` is true, deletes the local file and responds with a `400 Bad Request` containing the AI's `reasoning`.
  * **Database Persistence**: Inserts the parsed `severity`, `summary`, and JSONB `gemini_triage_metadata` directly into the database.
  * **Reliability Fallback**: On API errors, network issues, or timeouts, logs the issue, sets `severity` to 1, and lets the submission proceed smoothly.

---

## 🧪 Route and Controller Code References

### `backend/routes/issues.js`
The route uses `upload.single("file")` to process the file upload via Multer before executing `createIssue`:
```javascript
router.post("/", upload.single("file"), issueController.createIssue);
```
No changes were needed for the route mapping itself since Multer already supplies `req.file` cleanly to the controller.
