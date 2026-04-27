const fs = require('fs');
const csv = require('csv-parser');
const Volunteer = require('../models/Volunteer');
const logger = require('../utils/logger');

exports.importVolunteersFromCSV = async (filePath) => {
  return new Promise((resolve, reject) => {
    let batch = [];
    const results = { imported: 0, failed: 0, errors: [] };
    const BATCH_SIZE = 100;

    const flushBatch = async () => {
      if (!batch.length) return;
      try {
        await Volunteer.insertMany(batch, { ordered: false });
        results.imported += batch.length;
      } catch (err) {
        // Fallback: insert one-by-one to isolate failures
        for (const doc of batch) {
          try {
            await Volunteer.create(doc);
            results.imported++;
          } catch (e) {
            results.failed++;
            results.errors.push({ email: doc.email, error: e.message });
          }
        }
      }
      batch = [];
    };

    const stream = fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        batch.push({
          name: row.name?.trim(),
          email: row.email?.trim().toLowerCase(),
          password: row.password?.trim() || Math.random().toString(36).slice(-10),
          phone: row.phone?.trim(),
          role: ['volunteer','team_leader','coordinator','field_supervisor','data_analyst','ngo_partner','admin'].includes(row.role)
            ? row.role
            : 'volunteer',
          status: ['active','inactive','deployed','on leave'].includes(row.status)
            ? row.status
            : 'active',
          location: {
            city: row.city?.trim() || '',
            area: row.area?.trim() || ''
          },
          skills: row.skills
            ? row.skills.split(';').map(s => s.trim()).filter(Boolean)
            : [],
          authProvider: 'local'
        });

        if (batch.length >= BATCH_SIZE) {
          stream.pause();
          flushBatch().then(() => stream.resume()).catch(reject);
        }
      })
      .on('end', async () => {
        await flushBatch();
        fs.unlink(filePath, () => {}); // Clean up temp file
        logger.info(`Volunteer import finished: ${results.imported} imported, ${results.failed} failed`);
        resolve(results);
      })
      .on('error', reject);
  });
};