const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const { runFullImport } = require('./services/csvImportService');

// Load env variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smartvcs', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(async () => {
  console.log('MongoDB Connected. Initializing Data Pipeline...');
  
  // Point to the folder where your CSVs live
  const dataDirectory = path.join(__dirname, 'data');
  
  try {
    // Run the massive import!
    await runFullImport(dataDirectory);
    console.log('Data Pipeline execution finished successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Pipeline failed:', error);
    process.exit(1);
  }
}).catch(err => {
  console.error('Database connection failed:', err);
  process.exit(1);
});