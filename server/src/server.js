const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');

const startServer = async () => {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`RepairProof API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start RepairProof server:', err.message);
    process.exit(1);
  }
};

startServer();
