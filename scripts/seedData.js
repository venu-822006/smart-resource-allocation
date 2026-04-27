// scripts/seedData.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables from the .env file in the root directory
dotenv.config({ path: '../.env' }); 

const Volunteer = require('../backend/models/Volunteer');
const Need = require('../backend/models/Need');
const Survey = require('../backend/models/Survey');

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Chennai'];
const AREAS = ['Koramangala', 'Indiranagar', 'Whitefield', 'Jayanagar', 'BTM Layout', 'HSR Layout'];

// Ensured these strictly match the categories used in your Need templates
const SKILLS = ['medical_health', 'education', 'construction', 'mental_health', 'logistics', 'food_water', 'childcare', 'elderly_support', 'women_safety'];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const seedDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartvcs';
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Clear existing collections
    await Promise.all([
      Volunteer.deleteMany({}), 
      Need.deleteMany({}), 
      Survey.deleteMany({})
    ]);
    console.log('🧹 Cleared existing data');

    // 1. Create coordinator
    const coordinator = await Volunteer.create({
      name: 'Priya Sharma',
      email: 'coordinator@smartvcs.org',
      password: 'password123', // Note: Ensure your Volunteer model has a pre('save') hook to hash this!
      phone: '+91 9876543210',
      role: 'coordinator',
      location: { area: 'Koramangala', city: 'Bengaluru', maxTravelKm: 20 },
      skills: [{ category: 'logistics', proficiency: 'expert' }],
      status: 'active',
      performance: { tasksCompleted: 45, tasksAssigned: 50, hoursContributed: 200, reliabilityScore: 90 }
    });
    console.log('👤 Created Coordinator profile');

    // 2. Create volunteers
    const volunteers = [];
    for (let i = 0; i < 20; i++) {
      const v = await Volunteer.create({
        name: `Volunteer ${i + 1}`,
        email: `volunteer${i+1}@test.com`,
        password: 'password123',
        role: 'volunteer',
        location: { area: rand(AREAS), city: 'Bengaluru', maxTravelKm: randInt(5, 15) },
        skills: [
          { category: rand(SKILLS), proficiency: rand(['beginner','intermediate','expert']) },
          { category: rand(SKILLS), proficiency: 'intermediate' }
        ],
        status: rand(['active','active','active','deployed']),
        availability: [0,1,2,3,4,5,6].slice(0, randInt(3,6)).map(d => ({ dayOfWeek: d, startTime: '09:00', endTime: '17:00', isAvailable: true })),
        performance: {
          tasksCompleted: randInt(0, 20),
          tasksAssigned: randInt(5, 25),
          hoursContributed: randInt(10, 150),
          reliabilityScore: randInt(50, 100)
        }
      });
      volunteers.push(v);
    }
    console.log(`🧑‍🤝‍🧑 Created ${volunteers.length} volunteer profiles`);

    // 3. Create needs
    const needTemplates = [
      { title: 'Emergency food supplies for flood victims', category: 'food_water', urgency: 'critical', affectedCount: 150 },
      { title: 'Medical camp needed in underserved area', category: 'medical_health', urgency: 'high', affectedCount: 60 },
      { title: 'School books for underprivileged children', category: 'education', urgency: 'medium', affectedCount: 40 },
      { title: 'Shelter repair for displaced families', category: 'shelter_housing', urgency: 'high', affectedCount: 25 },
      { title: 'Mental health counseling for trauma survivors', category: 'mental_health', urgency: 'medium', affectedCount: 30 },
      { title: 'Elderly care support in care home', category: 'elderly_support', urgency: 'medium', affectedCount: 15 },
      { title: 'Skill training for unemployed youth', category: 'employment', urgency: 'low', affectedCount: 50 },
      { title: 'Nutritional support for malnourished children', category: 'food_water', urgency: 'critical', affectedCount: 80 },
      { title: 'Women safety awareness program', category: 'women_safety', urgency: 'medium', affectedCount: 200 },
      { title: 'Disaster relief coordination needed', category: 'disaster_relief', urgency: 'critical', affectedCount: 500 }
    ];

    for (const template of needTemplates) {
      await Need.create({
        ...template,
        description: `Urgent community need: ${template.title}. Immediate volunteer assistance required.`,
        location: { area: rand(AREAS), city: 'Bengaluru' },
        volunteersRequired: randInt(2, 8),
        requiredSkills: [rand(SKILLS), rand(SKILLS)],
        source: { type: 'manual', reportedBy: 'Field Worker', reportedAt: new Date() }
      });
    }
    console.log('🚨 Created 10 sample community needs');

    // 4. Create a sample survey
    await Survey.create({
      title: 'Weekly Community Assessment - Koramangala',
      type: 'community_needs',
      location: { area: 'Koramangala', city: 'Bengaluru' },
      conductedBy: { name: 'Rahul Field Worker', organization: 'NGO Partners', volunteerId: coordinator._id },
      conductedAt: new Date(),
      responses: [
        { questionId: 'q1', question: 'What are the main needs?', answer: '50 families urgently need food and clean water after the recent flooding', answerType: 'text' },
        { questionId: 'q2', question: 'Health concerns?', answer: 'Several children are sick and need medical attention immediately', answerType: 'text' },
        { questionId: 'q3', question: 'Education?', answer: 'School children have no books or stationery since the displacement', answerType: 'text' }
      ],
      status: 'pending'
    });
    console.log('📝 Created sample field survey');

    console.log('\n=======================================');
    console.log('✅ DATABASE SEEDING COMPLETE!');
    console.log('=======================================');
    console.log('Coordinator login: coordinator@smartvcs.org / password123');
    console.log('Volunteer login:   volunteer1@test.com / password123\n');

    await mongoose.disconnect();
    process.exit(0); // Exit successfully
    
  } catch (error) {
    console.error('\n❌ ERROR DURING SEEDING:\n', error);
    await mongoose.disconnect();
    process.exit(1); // Exit with failure code
  }
};

seedDB();