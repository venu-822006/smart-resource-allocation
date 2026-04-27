const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
const Need = require('../models/Need');
const Survey = require('../models/Survey');
const Volunteer = require('../models/Volunteer');

// Helper to categorize 911 calls into our system categories
const map911Category = (title) => {
  if (!title) return 'other';
  const mainType = title.split(':')[0]; 
  if (mainType === 'EMS') return 'medical';
  if (mainType === 'Fire') return 'fire';
  if (mainType === 'Traffic') return 'logistics';
  return 'other';
};

const mapUrgency = (title) => {
  if (!title) return 'medium';
  const upper = title.toUpperCase();
  if (upper.includes('CARDIAC') || upper.includes('FIRE ALARM') || upper.includes('RESCUE')) return 'critical';
  if (upper.includes('ACCIDENT') || upper.includes('OVERDOSE')) return 'high';
  if (upper.includes('DISABLED VEHICLE')) return 'low';
  return 'medium';
};

exports.runFullImport = async (dataDirectory) => {
  console.log('--- Starting Data Pipeline ---');

  // 1. Clear old data so we don't get duplicates
  console.log('Clearing old database records...');
  await Need.deleteMany();
  await Survey.deleteMany();
  await Volunteer.deleteMany();

  // 2. Import 911 Calls from 911.csv into "Needs"
  console.log('Reading 911.csv...');
  const needsData = [];
  const parser911 = fs.createReadStream(path.join(dataDirectory, '911.csv')).pipe(parse({ columns: true, from_line: 1, to_line: 150 })); 
  
  for await (const record of parser911) {
    needsData.push({
      title: record.title,
      category: map911Category(record.title),
      urgency: mapUrgency(record.title),
      description: `Reported incident at ${record.addr}. Timestamp: ${record.timeStamp}.`,
      affectedCount: Math.floor(Math.random() * 10) + 1,
      volunteersRequired: Math.floor(Math.random() * 4) + 1,
      status: 'open',
      location: {
        area: record.twp || 'Unknown Township',
        city: 'Montgomery County' 
      }
    });
  }
  await Need.insertMany(needsData);
  console.log(`✅ Saved ${needsData.length} Needs to MongoDB!`);

  // 3. Import Disaster Messages from disaster_messages.csv into "Surveys"
  console.log('Reading disaster_messages.csv...');
  const surveysData = [];
  const parserMessages = fs.createReadStream(path.join(dataDirectory, 'disaster_messages.csv')).pipe(parse({ columns: true, from_line: 1, to_line: 50 }));
  
  for await (const record of parserMessages) {
    surveysData.push({
      area: 'Global Response',
      category: 'general',
      urgency: record.genre === 'direct' ? 'high' : 'medium',
      description: record.message,
      submittedBy: 'Field Reporter',
      processed: false
    });
  }
  await Survey.insertMany(surveysData);
  console.log(`✅ Saved ${surveysData.length} Surveys to MongoDB!`);

  // 4. Create some fake volunteers so our app has someone to assign
  console.log('Creating Volunteers...');
  const vols = [
    { name: 'Ananya Krishnan', email: 'ananya@ngo.org', role: 'team_leader', skills: ['first_aid', 'logistics'], location: { area: 'LOWER PROVIDENCE', city: 'Montgomery County' } },
    { name: 'Ravi Shankar', email: 'ravi@vol.org', role: 'volunteer', skills: ['medical'], location: { area: 'HORSHAM', city: 'Montgomery County' } },
    { name: 'Priya Mehta', email: 'priya@ngo.org', role: 'field_supervisor', skills: ['logistics', 'coordination'], location: { area: 'NORRISTOWN', city: 'Montgomery County' } },
  ];
  await Volunteer.insertMany(vols);
  console.log(`✅ Saved ${vols.length} Volunteers to MongoDB!`);

  console.log('--- Database is now fully populated! ---');
};