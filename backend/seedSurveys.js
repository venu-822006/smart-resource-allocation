const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables from the .env file in the root directory
dotenv.config({ path: '../.env' }); 

const Survey = require('./models/Survey');

const seedSurveys = async () => {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGO_URI (or MONGODB_URI) environment variable is required.');
    }
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Create surveys
    const surveys = [
      {
        title: 'Weekly Community Assessment - Koramangala',
        type: 'community_needs',
        location: { area: 'Koramangala', city: 'Bengaluru' },
        conductedBy: { name: 'Rahul Field Worker', organization: 'NGO Partners' },
        conductedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        responses: [
          { questionId: 'q1', question: 'What are the main needs?', answer: '50 families urgently need food and clean water after the recent flooding', answerType: 'text' },
          { questionId: 'q2', question: 'Health concerns?', answer: 'Several children are sick and need medical attention immediately', answerType: 'text' },
          { questionId: 'q3', question: 'Education?', answer: 'School children have no books or stationery since the displacement', answerType: 'text' }
        ],
        status: 'pending'
      },
      {
        title: 'Post-Storm Infrastructure Check - Indiranagar',
        type: 'field_assessment',
        location: { area: 'Indiranagar', city: 'Bengaluru' },
        conductedBy: { name: 'Priya Sharma', organization: 'City Volunteers' },
        conductedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        responses: [
          { questionId: 'q1', question: 'Are roads accessible?', answer: 'Main roads are clear, but 3rd cross is blocked by a fallen tree.', answerType: 'text' },
          { questionId: 'q2', question: 'Is electricity restored?', answer: 'No, power lines are still down in sector 4.', answerType: 'text' },
          { questionId: 'q3', question: 'Water supply?', answer: 'Water supply is contaminated, need drinking water tanks.', answerType: 'text' }
        ],
        status: 'processing'
      },
      {
        title: 'Volunteer Feedback - Medical Camp',
        type: 'volunteer_feedback',
        location: { area: 'Whitefield', city: 'Bengaluru' },
        conductedBy: { name: 'Dr. Amit Patel', organization: 'HealthFirst' },
        conductedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        responses: [
          { questionId: 'v1', question: 'How was the coordination?', answer: 'Coordination was excellent, but we were short on pediatric medicines.', answerType: 'text' },
          { questionId: 'v2', question: 'Would you volunteer again?', answer: 'Yes', answerType: 'boolean' },
          { questionId: 'v3', question: 'Suggestions for improvement?', answer: 'Please arrange better crowd control next time.', answerType: 'text' }
        ],
        status: 'processed',
        isProcessed: true
      },
      {
        title: 'Impact Assessment - Winter Drive',
        type: 'impact_assessment',
        location: { area: 'Delhi NCR', city: 'Delhi' },
        conductedBy: { name: 'Neha Gupta', organization: 'Warmth for All' },
        conductedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        responses: [
          { questionId: 'i1', question: 'How many blankets distributed?', answer: 450, answerType: 'number' },
          { questionId: 'i2', question: 'Did it reach the target demographic?', answer: 'Yes, primarily elderly and homeless families.', answerType: 'text' },
          { questionId: 'i3', question: 'Remaining needs?', answer: 'Need more winter coats for children under 10.', answerType: 'text' }
        ],
        status: 'processed',
        isProcessed: true
      },
      {
        title: 'Community Needs Survey - Dharavi',
        type: 'community_needs',
        location: { area: 'Dharavi', city: 'Mumbai' },
        conductedBy: { name: 'Sanjay Dutt', organization: 'Mumbai Cares' },
        conductedAt: new Date(),
        responses: [
          { questionId: 'c1', question: 'Primary health concern?', answer: 'Outbreak of dengue cases in block B.', answerType: 'text' },
          { questionId: 'c2', question: 'Immediate requirement?', answer: 'Mosquito nets and fogging in the area.', answerType: 'text' }
        ],
        status: 'pending'
      }
    ];

    await Survey.insertMany(surveys);
    console.log(`📝 Successfully inserted ${surveys.length} sample surveys`);

    console.log('\n=======================================');
    console.log('✅ SURVEY SEEDING COMPLETE!');
    console.log('=======================================');

    await mongoose.disconnect();
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ ERROR DURING SEEDING:\n', error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedSurveys();