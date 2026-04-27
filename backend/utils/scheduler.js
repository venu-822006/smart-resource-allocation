const cron = require('node-cron');
const { autoMatchUrgentNeeds } = require('../services/matchingService');
const { processPendingSurveys } = require('../services/surveyService');
const logger = require('../utils/logger');

const initScheduler = (io) => {
  // Auto-match urgent needs every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    logger.info('CRON: Running auto-match for urgent needs');
    const matched = await autoMatchUrgentNeeds();
    if (matched > 0 && io) io.to('role:coordinator').emit('autoMatch:complete', { matched });
  });

  // Process pending surveys every hour
  cron.schedule('0 * * * *', async () => {
    logger.info('CRON: Processing pending surveys');
    const result = await processPendingSurveys();
    logger.info(`CRON: Processed ${result.surveysProcessed} surveys, ${result.totalNeedsExtracted} needs extracted`);
  });

  logger.info('Scheduler initialized');
};

module.exports = initScheduler;
