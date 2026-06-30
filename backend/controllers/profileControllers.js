const pool = require('../config/db.js');
const xss = require('xss');
const { asyncHandler } = require('../utils/asyncHandler.js');
const { uploadOnCloudinary } = require('../utils/cloudinary.js');

// Get user profile by Clerk ID
const getUserByClerkId = asyncHandler(async (req, res) => {
  const { clerkUserId } = req.params;
  
  const result = await pool.query("SELECT * FROM users WHERE clerk_user_id = $1", [clerkUserId]);
  const user = result.rows[0];
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const isComplete = !!(user.name && user.email && user.location);

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    profilePictureUrl: user.profile_picture_url || null,
    isProfileComplete: isComplete
  });
});

// Update user profile
const updateUserProfile = asyncHandler(async (req, res) => {
  const { clerkUserId } = req.params;
  const { name, email, location, profilePictureUrl } = req.body;

  // Validate required fields
  if (!name || !email || !location) {
    return res.status(400).json({ 
      error: 'Name, email, and location are required' 
    });
  }

  // Sanitize inputs
  const sanitizedName = xss(name);
  const sanitizedEmail = xss(email);
  const sanitizedLocation = xss(location);

  // Check if email is already taken by another user
  const existingUserResult = await pool.query(
    "SELECT * FROM users WHERE email = $1 AND (clerk_user_id IS NULL OR clerk_user_id != $2)",
    [sanitizedEmail, clerkUserId]
  );
  
  if (existingUserResult.rows.length > 0) {
    return res.status(409).json({ error: 'Email already taken by another user' });
  }

  // Update user
  let queryText;
  let params;
  if (profilePictureUrl) {
    queryText = `
      UPDATE users 
      SET name = $1, email = $2, location = $3, profile_picture_url = $4, updated_at = CURRENT_TIMESTAMP
      WHERE clerk_user_id = $5 
      RETURNING *
    `;
    params = [sanitizedName, sanitizedEmail, sanitizedLocation, xss(profilePictureUrl), clerkUserId];
  } else {
    queryText = `
      UPDATE users 
      SET name = $1, email = $2, location = $3, updated_at = CURRENT_TIMESTAMP
      WHERE clerk_user_id = $4 
      RETURNING *
    `;
    params = [sanitizedName, sanitizedEmail, sanitizedLocation, clerkUserId];
  }

  const result = await pool.query(queryText, params);
  const user = result.rows[0];

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const isComplete = !!(user.name && user.email && user.location);

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    profilePictureUrl: user.profile_picture_url || null,
    isProfileComplete: isComplete,
    message: 'Profile updated successfully'
  });
});

// Create or update user profile (for Clerk integration)
const createOrUpdateUserProfile = asyncHandler(async (req, res) => {
  const { clerkUserId, email, name, location, profilePictureUrl } = req.body;

  if (!clerkUserId || !email) {
    return res.status(400).json({ 
      error: 'Clerk user ID and email are required' 
    });
  }

  // Try to find existing user by Clerk ID
  const existingUserResult = await pool.query("SELECT * FROM users WHERE clerk_user_id = $1", [clerkUserId]);
  let user = existingUserResult.rows[0];

  if (user) {
    // Update existing user
    const updateResult = await pool.query(
      `UPDATE users 
       SET email = $1, 
           name = COALESCE($2, name), 
           location = COALESCE($3, location), 
           profile_picture_url = COALESCE($4, profile_picture_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE clerk_user_id = $5 
       RETURNING *`,
      [email, name || null, location || null, profilePictureUrl || null, clerkUserId]
    );
    user = updateResult.rows[0];
  } else {
    // Create new user
    const role = email.endsWith(process.env.DOMAIN_NAME || '@admin.com') ? 'admin' : 'user';
    const insertResult = await pool.query(
      `INSERT INTO users (clerk_user_id, email, name, location, profile_picture_url, password, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [clerkUserId, email, name || null, location || null, profilePictureUrl || null, 'clerk-auth', role]
    );
    user = insertResult.rows[0];
  }

  const isComplete = !!(user.name && user.email && user.location);

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    profilePictureUrl: user.profile_picture_url || null,
    isProfileComplete: isComplete,
    message: isComplete ? 'Profile complete' : 'Profile incomplete'
  });
});

module.exports = {
  getUserByClerkId,
  updateUserProfile,
  createOrUpdateUserProfile,
  // Upload and set user's profile picture
  uploadProfilePicture: asyncHandler(async (req, res) => {
    const { clerkUserId } = req.params;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const localFilePath = req.file.path;
    const cloudinaryResponse = await uploadOnCloudinary(localFilePath);

    if (!cloudinaryResponse) {
      return res.status(500).json({ error: 'Failed to upload image' });
    }

    const imageUrl = cloudinaryResponse.secure_url;

    const result = await pool.query(
      `UPDATE users 
       SET profile_picture_url = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE clerk_user_id = $2 
       RETURNING *`,
      [imageUrl, clerkUserId]
    );
    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ profilePictureUrl: imageUrl });
  })
};
