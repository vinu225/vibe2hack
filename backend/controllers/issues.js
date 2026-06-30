const pool = require('../config/db.js');
const sendEmail = require('../utils/sendEmail');
const { asyncHandler } = require('../utils/asyncHandler'); 
const { uploadFromBuffer } = require("../utils/cloudinary.js");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// ─── Twitter dispatch (optional) ───────────────────────────────────────────
let twitterClient = null;
if (process.env.ENABLE_TWITTER_DISPATCH === 'true') {
  const { TwitterApi } = require('twitter-api-v2');
  twitterClient = new TwitterApi({
    appKey:      process.env.TWITTER_API_KEY,
    appSecret:   process.env.TWITTER_API_SECRET,
    accessToken: process.env.TWITTER_ACCESS_TOKEN,
    accessSecret: process.env.TWITTER_ACCESS_SECRET,
  });
}

// ─── Helper: extract file from req.files (memoryUpload fields format) ──────
function getUploadedFile(req, fieldName) {
  if (req.files && req.files[fieldName] && req.files[fieldName][0]) {
    return req.files[fieldName][0];
  }
  return null;
}

// ─── createIssue ────────────────────────────────────────────────────────────
const createIssue = asyncHandler(async (req, res) => {
  const { title, description, phone, email, notifyByEmail } = req.body;

  // Parse location data from Vibe_codeing LocationPicker
  const latitude  = parseFloat(req.body.latitude)  || null;
  const longitude = parseFloat(req.body.longitude) || null;
  let locationText = req.body.location_text || '';
  if (latitude && longitude && !locationText) {
    locationText = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  }

  // Parse citizen severity (1-5) from Vibe_codeing SeveritySlider
  const citizenSeverity = parseInt(req.body.severity) || 3;

  // Extract uploaded files from memory storage
  const imageFile = getUploadedFile(req, 'file');
  const audioFile = getUploadedFile(req, 'audio');

  if (!title || !description || !email) {
    return res.status(400).json({ error: "Title, description, and email are required" });
  }

  // ── 1. Gemini AI Triage ─────────────────────────────────────────────────
  let aiResult = {
    is_spam: false,
    is_toxic: false,
    is_duplicate: false,
    is_valid_hazard: true,
    rejection_reason: null,
    severity: citizenSeverity,
    blended_severity: citizenSeverity,
    category: '',
    summary: description.substring(0, 150),
    reasoning: "AI Triage Fallback"
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const systemInstruction = `You are a Civic Triage Officer for CivicLens. Analyze this report.
Title: ${title}
Description: ${description}
Citizen Severity Rating: ${citizenSeverity}/5

Tasks:
1. Is this spam, gibberish, toxic, or non-civic content?
2. Does it resemble other recent issues (semantic duplicate)?
3. If an image is attached, is it a real civic infrastructure hazard (not a selfie or irrelevant photo)?
4. Classify the civic department category and assign an AI Severity Score (1-5).
5. Compute blended_severity = (ai_severity * 0.6) + (citizen_severity * 0.4)

Respond with VALID JSON ONLY. No markdown, no extra text.
Schema: {
  "is_spam": boolean,
  "is_toxic": boolean,
  "is_duplicate": boolean,
  "is_valid_hazard": boolean,
  "rejection_reason": string | null,
  "category": "road_infrastructure" | "sanitation_and_waste" | "water_and_sewage" | "electrical_and_lighting" | "other" | "",
  "ai_severity": number,
  "blended_severity": number,
  "summary": string,
  "reasoning": string
}`;

      const contents = [systemInstruction];

      // Attach image buffer inline if available (from camera capture or file upload)
      if (imageFile) {
        contents.push({
          inlineData: {
            data: imageFile.buffer.toString("base64"),
            mimeType: imageFile.mimetype
          }
        });
      }

      // Attach audio buffer inline if available (from voice note)
      if (audioFile) {
        contents.push({
          inlineData: {
            data: audioFile.buffer.toString("base64"),
            mimeType: audioFile.mimetype
          }
        });
      }

      const result = await model.generateContent({
        contents,
        generationConfig: { responseMimeType: "application/json" }
      });

      const responseText = result.response.text();
      console.log("Gemini Response:", responseText);

      let cleanedResponse = responseText.trim();
      if (cleanedResponse.startsWith("```")) {
        cleanedResponse = cleanedResponse.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
      }

      const parsed = JSON.parse(cleanedResponse);
      if (parsed) {
        const aiSeverity = typeof parsed.ai_severity === 'number' ? parsed.ai_severity : citizenSeverity;
        const blended    = parseFloat(((aiSeverity * 0.6) + (citizenSeverity * 0.4)).toFixed(2));
        aiResult = {
          is_spam:          !!parsed.is_spam,
          is_toxic:         !!parsed.is_toxic,
          is_duplicate:     !!parsed.is_duplicate,
          is_valid_hazard:  parsed.is_valid_hazard !== false,
          rejection_reason: parsed.rejection_reason || null,
          category:         parsed.category || '',
          severity:         aiSeverity,
          blended_severity: blended,
          summary:          parsed.summary || description.substring(0, 150),
          reasoning:        parsed.reasoning || ''
        };
      }
    } catch (err) {
      console.error("Gemini API call failed, falling back to defaults:", err);
      aiResult.reasoning = "Fallback due to API error: " + err.message;
    }
  } else {
    console.warn("GEMINI_API_KEY not defined. AI Triage skipped.");
  }

  // ── 2. Reject spam/toxic/invalid media ──────────────────────────────────
  if (aiResult.is_spam || aiResult.is_toxic) {
    return res.status(400).json({ 
      error: "Issue rejected: Content flagged as spam or toxic.", 
      reasoning: aiResult.reasoning 
    });
  }
  if (!aiResult.is_valid_hazard && imageFile) {
    return res.status(400).json({
      error: aiResult.rejection_reason || "Rejection: The attached media does not depict a valid civic hazard."
    });
  }

  // ── 3. Cloudinary Upload (from buffer) ──────────────────────────────────
  let fileUrl = null;
  if (imageFile) {
    try {
      const cloudinaryResponse = await uploadFromBuffer(imageFile.buffer);
      if (cloudinaryResponse) {
        fileUrl = cloudinaryResponse.secure_url;
      } else {
        return res.status(500).json({ error: "Failed to upload image to Cloudinary" });
      }
    } catch (err) {
      console.error("Cloudinary upload error:", err);
      return res.status(500).json({ error: "Failed to upload image to Cloudinary" });
    }
  }

  // ── 4. Build triage metadata (includes location + audio flag) ───────────
  const triageMetadata = {
    ...aiResult,
    location: { latitude, longitude },
    has_audio: !!audioFile,
    citizen_severity: citizenSeverity
  };

  // ── 5. PostgreSQL Insert ─────────────────────────────────────────────────
  const dbResult = await pool.query(
    `INSERT INTO issues (title, description, phone, email, notify_by_email, image_url, severity, summary, category, location, gemini_triage_metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      title,
      description,
      phone,
      email,
      notifyByEmail === 'true',
      fileUrl,
      Math.round(aiResult.blended_severity),
      aiResult.summary,
      aiResult.category,
      locationText,
      JSON.stringify(triageMetadata)
    ]
  );
  const issue = dbResult.rows[0];

  // ── 6. Optional Twitter/X Dispatch ──────────────────────────────────────
  let tweetUrl = null;
  if (twitterClient && imageFile) {
    try {
      console.log('[Twitter] Uploading media...');
      const mediaId = await twitterClient.v1.uploadMedia(imageFile.buffer, { mimeType: imageFile.mimetype });
      const tweetText =
        `🚨 Civic Hazard Reported via CivicLens\n` +
        `Category: ${aiResult.category || 'General'}\n` +
        `Severity: ${aiResult.blended_severity}/5\n` +
        `${aiResult.summary}\n\n` +
        `#CivicLens #CivicReport`;
      const tweetResponse = await twitterClient.v2.tweet({ text: tweetText, media: { media_ids: [mediaId] } });
      tweetUrl = `https://x.com/i/status/${tweetResponse.data.id}`;
      console.log('[Twitter] Dispatched:', tweetUrl);
    } catch (err) {
      console.error('[Twitter] Dispatch failed (non-fatal):', err.message);
    }
  }

  // ── 7. Email Notification ────────────────────────────────────────────────
  if (issue.notify_by_email && issue.email) {
    await sendEmail(
      issue.email,
      'CivicLens – Issue Submitted Successfully',
      `<p>Your issue <strong>${issue.title}</strong> has been received and is being reviewed.</p>
       <p>AI Severity Score: <strong>${aiResult.blended_severity}/5</strong></p>
       ${tweetUrl ? `<p>Publicly dispatched: <a href="${tweetUrl}">${tweetUrl}</a></p>` : ''}`
    ).catch(e => console.error('Email send error:', e));
  }

  const issueResponse = {
    ...issue,
    fileUrl:              issue.image_url,
    notifyByEmail:        issue.notify_by_email,
    createdAt:            issue.created_at,
    severity:             issue.severity,
    summary:              issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata,
    tweetUrl
  };

  return res.status(201).json({ message: 'Issue submitted successfully', issue: issueResponse });
});

// ─── getAllIssues ────────────────────────────────────────────────────────────
const getAllIssues = asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT * FROM issues ORDER BY created_at DESC`);
  const issues = result.rows.map(issue => ({
    ...issue,
    fileUrl:              issue.image_url,
    notifyByEmail:        issue.notify_by_email,
    createdAt:            issue.created_at,
    severity:             issue.severity,
    summary:              issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  }));
  return res.json(issues);
});

// ─── updateIssueStatus ───────────────────────────────────────────────────────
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
      'CivicLens – Issue Status Update',
      `<p>Your issue <strong>${issue.title}</strong> is now <strong>${newStatus}</strong>.</p>`
    ).catch(e => console.error('Email send error:', e));
  }

  return res.json({ message: 'Status updated successfully.' });
});

// ─── getIssueById ────────────────────────────────────────────────────────────
const getIssueById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: 'Invalid issue ID format' });
  }

  const result = await pool.query(`SELECT * FROM issues WHERE id = $1`, [id]);
  const issue = result.rows[0];
  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  return res.json({
    ...issue,
    fileUrl:              issue.image_url,
    notifyByEmail:        issue.notify_by_email,
    createdAt:            issue.created_at,
    severity:             issue.severity,
    summary:              issue.summary,
    geminiTriageMetadata: issue.gemini_triage_metadata
  });
});

// ─── deleteIssue ─────────────────────────────────────────────────────────────
const deleteIssue = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: "Invalid issue ID format" });
  }

  const result = await pool.query(`DELETE FROM issues WHERE id = $1 RETURNING *`, [id]);
  const issue = result.rows[0];
  if (!issue) return res.status(404).json({ error: "Issue not found" });

  return res.json({
    message: "Issue deleted successfully",
    issue: {
      ...issue,
      fileUrl:              issue.image_url,
      notifyByEmail:        issue.notify_by_email,
      createdAt:            issue.created_at,
      severity:             issue.severity,
      summary:              issue.summary,
      geminiTriageMetadata: issue.gemini_triage_metadata
    }
  });
});

// ─── updateIssue ─────────────────────────────────────────────────────────────
const updateIssue = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (isNaN(parseInt(id))) {
    return res.status(400).json({ error: "Invalid issue ID format" });
  }

  const { title, description, phone, email, notifyByEmail } = req.body;

  let fileUrl = null;
  const imageFile = getUploadedFile(req, 'file');
  if (imageFile) {
    try {
      const cloudinaryResponse = await uploadFromBuffer(imageFile.buffer);
      if (cloudinaryResponse) {
        fileUrl = cloudinaryResponse.secure_url;
      } else {
        return res.status(500).json({ error: "Failed to upload file to Cloudinary" });
      }
    } catch (err) {
      return res.status(500).json({ error: "Failed to upload file to Cloudinary" });
    }
  }

  let fields = [];
  let params = [];
  let paramCount = 1;

  if (title)       { fields.push(`title = $${paramCount++}`);        params.push(title); }
  if (description) { fields.push(`description = $${paramCount++}`);  params.push(description); }
  if (phone)       { fields.push(`phone = $${paramCount++}`);        params.push(phone); }
  if (email)       { fields.push(`email = $${paramCount++}`);        params.push(email); }
  if (notifyByEmail !== undefined) {
    fields.push(`notify_by_email = $${paramCount++}`);
    params.push(notifyByEmail === 'true');
  }
  if (fileUrl) { fields.push(`image_url = $${paramCount++}`); params.push(fileUrl); }

  if (fields.length === 0) return res.status(400).json({ error: "Nothing to update" });

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(id);

  const result = await pool.query(
    `UPDATE issues SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );
  const updatedIssue = result.rows[0];
  if (!updatedIssue) return res.status(404).json({ error: "Issue not found" });

  if (updatedIssue.notify_by_email && updatedIssue.email) {
    await sendEmail(
      updatedIssue.email,
      "CivicLens – Issue Updated",
      `<p>Your issue <strong>${updatedIssue.title}</strong> has been updated successfully.</p>`
    ).catch(e => console.error('Email send error:', e));
  }

  return res.json({
    message: "Issue updated successfully",
    issue: {
      ...updatedIssue,
      fileUrl:              updatedIssue.image_url,
      notifyByEmail:        updatedIssue.notify_by_email,
      createdAt:            updatedIssue.created_at,
      severity:             updatedIssue.severity,
      summary:              updatedIssue.summary,
      geminiTriageMetadata: updatedIssue.gemini_triage_metadata
    }
  });
});

module.exports = { createIssue, getAllIssues, updateIssueStatus, getIssueById, deleteIssue, updateIssue };
