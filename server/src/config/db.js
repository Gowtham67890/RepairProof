const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (uriOverride) => {
  const uri = uriOverride || env.mongodbUri;

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Add your MongoDB Atlas connection string to server/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  if (env.nodeEnv !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}`);
  }

  return conn;
};

module.exports = connectDB;
