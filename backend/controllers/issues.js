const pool = require('../config/db.js');
const sendEmail = require('../utils/sendEmail');
const { asyncHandler } = require('../utils/asyncHandler'); 
const { uploadOnCloudinary } = require("../utils/cloudinary.js");

const createIssue = asyncHandler(async (req, res) => {
  const { title, description, phone, email, notifyByEmail } = req.body;

  if (!title || !description || !email) {
    return res.status(400).json({ error: "Title, description, and email are required" });
  }

  let fileUrl = null;

  if (req.file) {
    const localFilePath = req.file?.path;
    const cloudinaryResponse = await uploadOnCloudinary(localFilePath);
    console.log(cloudinaryResponse);

    if (cloudinaryResponse) {
      fileUrl = cloudinaryResponse.secure_url;
    } else {
      return res.status(500).json({ error: "Failed to upload file to Cloudinary" });
    }
  }

  const result = await pool.query(
    `INSERT INTO issues (title, description, phone, email, notify_by_email, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [title, description, phone, email, notifyByEmail === 'true', fileUrl]
  );
  const issue = result.rows[0];

  // Map database response to match mongoose format in case frontend expects _id
  const issueResponse = {
    ...issue,
    _id: issue.id,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at
  };

  return res.status(201).json({ message: 'Issue submitted successfully', issue: issueResponse });
});

const getAllIssues = asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT * FROM issues ORDER BY created_at DESC`);
  const issues = result.rows.map(issue => ({
    ...issue,
    _id: issue.id,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at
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
    _id: issue.id,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at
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
    _id: issue.id,
    fileUrl: issue.image_url,
    notifyByEmail: issue.notify_by_email,
    createdAt: issue.created_at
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
    _id: updatedIssue.id,
    fileUrl: updatedIssue.image_url,
    notifyByEmail: updatedIssue.notify_by_email,
    createdAt: updatedIssue.created_at
  };

  // 🔔 Send email if notifyByEmail is true and email exists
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
