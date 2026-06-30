const pool = require("../config/db");

// Initialize PostgreSQL database tables
const initDb = async () => {
  try {
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE,
        email VARCHAR(100) UNIQUE NOT NULL,
        password TEXT,
        role VARCHAR(20) DEFAULT 'user',
        name VARCHAR(100),
        location VARCHAR(255),
        profile_picture_url VARCHAR(500),
        clerk_user_id VARCHAR(100) UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("PostgreSQL 'users' table checked/created successfully.");

    // Create issues table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS issues (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        location VARCHAR(255) DEFAULT '',
        category VARCHAR(50) DEFAULT '',
        status VARCHAR(20) DEFAULT 'Pending',
        image_url VARCHAR(500),
        user_id INTEGER REFERENCES users(id),
        phone VARCHAR(20),
        email VARCHAR(100),
        notify_by_email BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("PostgreSQL 'issues' table checked/created successfully.");
  } catch (err) {
    console.error("Error creating database tables:", err);
  }
};

module.exports = initDb;