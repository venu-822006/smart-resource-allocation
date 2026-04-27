const fs = require('fs');
const mongoose = require('mongoose');
const csv = require('csv-parser');
require('dotenv').config({ path: '../.env' });

// Define a flexible Schema for the 911 Calls
const CallSchema = new mongoose.Schema({
  lat: Number,
  lng: Number,
  desc: String,
  zip: String,
  title: String,
  timeStamp: Date,
  twp: String,
  addr: String
});

const CallModel = mongoose.model('EmergencyCall', CallSchema);

async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  console.log('✅ MongoDB Connected for Bulk Ingestion');
}

async function ingestMassiveCSV(filePath, Model, batchSize = 5000) {
  return new Promise((resolve, reject) => {
    let batch = [];
    let totalProcessed = 0;

    console.log(`⏳ Starting ingestion for ${filePath}...`);
    
    // Create a read stream to avoid loading the whole 100k+ file into memory
    const stream = fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', async (row) => {
        batch.push(row);

        // When batch hits the limit, pause the stream and do a Bulk Insert
        if (batch.length >= batchSize) {
          stream.pause();
          try {
            await Model.insertMany(batch, { ordered: false });
            totalProcessed += batch.length;
            console.log(`⚡ Inserted ${totalProcessed} records...`);
            batch = []; // Clear the batch memory
            stream.resume(); // Resume reading the file
          } catch (error) {
            console.error('Batch Insert Error:', error.message);
            stream.resume();
          }
        }
      })
      .on('end', async () => {
        // Insert any remaining items in the final batch
        if (batch.length > 0) {
          try {
            await Model.insertMany(batch, { ordered: false });
            totalProcessed += batch.length;
          } catch (error) {
            console.error('Final Batch Error:', error.message);
          }
        }
        console.log(`🚀 Completed! Total ingested from ${filePath}: ${totalProcessed}`);
        resolve();
      })
      .on('error', (err) => reject(err));
  });
}

async function run() {
  await connectDB();
  
  // Clear existing data (optional)
  await CallModel.deleteMany({});
  
  console.time('IngestionTime'); // Start performance timer
  
  // Run the massive throughput ingestor
  await ingestMassiveCSV('../../911.csv', CallModel, 5000);
  // You can repeat this for data.csv and disaster_categories.csv
  
  console.timeEnd('IngestionTime'); // End performance timer
  process.exit(0);
}

run();