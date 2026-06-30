const fs = require('fs');
const pool = require('../config/db.js');
const sendEmail = require('../utils/sendEmail');
const { asyncHandler } = require('../utils/asyncHandler'); 
const { uploadOnCloudinary } = require("../utils/cloudinary.js");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const createIssue = asyncHandler(async (req, res) => {
  const { title, description, phone, email, notifyByEmail } = req.body;

  if (!title || !description || !email) {
    // If a file was uploaded by multer, clean it up before returning
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (e) { console.error(e); }
    }
    return res.status(400).json({ error: "Title, description, and email are required" });
  }

  // 1. AI Triage Pipeline
  let aiResult = {
    is_spam: false,
    is_toxic: false,
    is_duplicate: false,
    severity: 1,
    summary: description.substring(0, 150),
    reasoning: "AI Triage Fallback"
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const systemInstruction = `You are a Civic Triage Officer. Analyze this report: [Title: ${title}, Description: ${description}].
      1. Is this spam, gibberish, toxic, or non-civic content?
      2. Does it resemble other recent issues (semantic duplicate)?
      3. Provide a hazard severity (1-5) and a 1-sentence summary.
      Respond with VALID JSON ONLY. Do not include markdown backticks or extra text.
      Schema: { "is_spam": boolean, "is_toxic": boolean, "is_duplicate": boolean, "severity": number, "summary": string, "reasoning": string }`;

      const contents = [systemInstruction];

      if (req.file) {
        const fileBuffer = fs.readFileSync(req.file.path);
        contents.push({
          inlineData: {
            data: fileBuffer.toString("base64"),
            mimeType: req.file.mimetype
          }
        });
      }

      const result = await model.generateContent({
        contents,
        generationConfig: {
          responseMimeType: "application/json"
        }
      });

      const responseText = result.response.text();
      console.log("Gemini Response Text:", responseText);

      let cleanedResponse = responseText.trim();
      if (cleanedResponse.startsWith("```")) {
        cleanedResponse = cleanedResponse.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
      }

      const parsed = JSON.parse(cleanedResponse);
      if (parsed) {
        aiResult = {
          is_spam: !!parsed.is_spam,
          is_toxic: !!parsed.is_toxic,
          is_duplicate: !!parsed.is_duplicate,
          severity: typeof parsed.severity === 'number' ? parsed.severity : 1,
          summary: parsed.summary || description.substring(0, 150),
          reasoning: parsed.reasoning || ""
        };
      }
    } catch (err) {
      console.error("Gemini API call failed, falling back to defaults:", err);
      // Fallback guarantees: set severity to 1 and proceed
      aiResult.severity = 1;
      aiResult.reasoning = "Fallback due to API error: " + err.message;
    }
  } else {
    console.warn("GEMINI_API_KEY is not defined. AI Triage is skipped, using defaults.");
  }

  // 2. Reject if content is flagged as spam or toxic
  if (aiResult.is_spam || aiResult.is_toxic) {
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (e) { console.error(e); }
    }
    return res.status(400).json({ 
      error: "Issue rejected: Content flagged as spam or toxic.", 
      reasoning: aiResult.reasoning 
    });
  }

  // 3. Process Cloudinary Upload
  let fileUrl = null;
  if (req.file) {
    const localFilePath = req.file?.path;
    const cloudinaryResponse = await uploadOnCloudinary(localFilePath);
    console.log("Cloudinary Upload Response:", cloudinaryResponse);

    if (cloudinaryResponse) {
      fileUrl = cloudinaryResponse.secure_url;
    } else {
      return res.status(500).json({ error: "Failed to upload file to Cloudinary" });
    }
  }

  // 4. PostgreSQL Insert
  const result = await pool.query(
    `INSERT INTO issues (title, description, phone, email, notify_by_email, image_url, severity, summary, gemini_triage_metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [title, description, phone, email, notifyByEmail === 'true', fileUrl, aiResult.severity, aiResult.summary, JSON.stringify(aiResult)]
  );
  const issue = result.rows[0];

  const issueResponse = {
    ...issue,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at,
    severity: issue.severity,
    summary: issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  };

  return res.status(201).json({ message: 'Issue submitted successfully', issue: issueResponse });
});

const getAllIssues = asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT * FROM issues ORDER BY created_at DESC`);
  const issues = result.rows.map(issue => ({
    ...issue,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at,
    severity: issue.severity,
    summary: issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  }));
  return res.json(issues);
});

const updateIssueStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { newStatus } = req.body;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: 'Invalid issue ID format' });
  }

  const result = await pool.query(
    `UPDATE issues SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
    [newStatus, id]
  );
  const issue = result.rows[0];
  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  if (issue.notify_by_email && issue.email) {
    await sendEmail(
      issue.email,
      'Civix - Issue Status Update',
      `<p>Your issue <strong>${issue.title}</strong> is now <strong>${newStatus}</strong>.</p>`
    );
  }

  return res.json({ message: 'Status updated successfully.' });
});

const getIssueById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: 'Invalid issue ID format' });
  }

  const result = await pool.query(`SELECT * FROM issues WHERE id = $1`, [id]);
  const issue = result.rows[0];

  if (!issue) {
    return res.status(404).json({ error: 'Issue not found' });
  }

  const issueResponse = {
    ...issue,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at,
    severity: issue.severity,
    summary: issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  };

  return res.json(issueResponse);
});

const deleteIssue = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: "Invalid issue ID format" });
  }

  const result = await pool.query(`DELETE FROM issues WHERE id = $1 RETURNING *`, [id]);
  const issue = result.rows[0];

  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  const issueResponse = {
    ...issue,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at,
    severity: issue.severity,
    summary: issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  };

  return res.json({ message: "Issue deleted successfully", issue: issueResponse });
});

const updateIssue = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: "Invalid issue ID format" });
  }

  const { title, description, phone, email, notifyByEmail } = req.body;

  let fileUrl = null;
  if (req.file) {
    const localFilePath = req.file?.path;
    const cloudinaryResponse = await uploadOnCloudinary(localFilePath);

    if (cloudinaryResponse) {
      fileUrl = cloudinaryResponse.secure_url;
    } else {
      return res.status(500).json({ error: "Failed to upload file to Cloudinary" });
    }
  }

  let fields = [];
  let params = [];
  let paramCount = 1;

  if (title) {
    fields.push(`title = $${paramCount++}`);
    params.push(title);
  }
  if (description) {
    fields.push(`description = $${paramCount++}`);
    params.push(description);
  }
  if (phone) {
    fields.push(`phone = $${paramCount++}`);
    params.push(phone);
  }
  if (email) {
    fields.push(`email = $${paramCount++}`);
    params.push(email);
  }
  if (notifyByEmail !== undefined) {
    fields.push(`notify_by_email = $${paramCount++}`);
    params.push(notifyByEmail === 'true');
  }
  if (fileUrl) {
    fields.push(`image_url = $${paramCount++}`);
    params.push(fileUrl);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(id);

  const queryText = `
    UPDATE issues 
    SET ${fields.join(', ')} 
    WHERE id = $${paramCount} 
    RETURNING *
  `;

  const result = await pool.query(queryText, params);
  const updatedIssue = result.rows[0];

  if (!updatedIssue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  const issueResponse = {
    ...updatedIssue,
    fileUrl: updatedIssue.image_url,
    notifyByEmail: updatedIssue.notify_by_email,
    createdAt: updatedIssue.created_at,
    severity: updatedIssue.severity,
    summary: updatedIssue.summary,
    geminiTriageMetadata: updatedIssue.gemini_triage_metadata
  };

  if (issueResponse.notifyByEmail && issueResponse.email) {
    await sendEmail(
      issueResponse.email,
      "Civix - Issue Updated",
      `<p>Your issue <strong>${issueResponse.title}</strong> has been updated successfully.</p>
       <p>You can check the latest details in the system.</p>`
    );
  }

  return res.json({ message: "Issue updated successfully", issue: issueResponse });
});

module.exports = { createIssue, getAllIssues, updateIssueStatus, getIssueById, deleteIssue, updateIssue };
