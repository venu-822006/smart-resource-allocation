// tests/unit/surveyService.test.js
const { classifyCategory, detectUrgency } = require('../../backend/services/surveyService');

describe('Survey Service - NLP Classification', () => {

  describe('classifyCategory', () => {
    const cases = [
      ['50 families need food and water urgently', 'food_water'],
      ['patients need medical attention and medicine', 'medical_health'],
      ['homeless families need shelter after the flood', 'shelter_housing'],
      ['children need books and school supplies', 'education'],
      ['residents showing signs of depression and trauma', 'mental_health'],
      ['youth need job training and employment support', 'employment'],
      ['elderly citizens require daily care and assistance', 'elderly_support'],
      ['orphan children need welfare support', 'child_welfare'],
      ['women facing domestic violence need safety', 'women_safety'],
      ['flood disaster rescue operations needed', 'disaster_relief'],
    ];

    test.each(cases)('classifies "%s" as "%s"', (text, expected) => {
      expect(classifyCategory(text)).toBe(expected);
    });

    it('falls back to food_water for unrecognized text', () => {
      expect(classifyCategory('xyz unknown situation abc')).toBe('food_water');
    });
  });

  describe('detectUrgency', () => {
    it('detects critical urgency', () => {
      expect(detectUrgency('This is a life-threatening emergency with people dying')).toBe('critical');
      expect(detectUrgency('No food left, critical situation')).toBe('critical');
    });

    it('detects high urgency', () => {
      expect(detectUrgency('Urgent situation, serious medical condition')).toBe('high');
      expect(detectUrgency('Severe flooding, high risk of disease')).toBe('high');
    });

    it('detects medium urgency', () => {
      expect(detectUrgency('Families are struggling and need assistance')).toBe('medium');
    });

    it('detects low urgency', () => {
      expect(detectUrgency('This would help people eventually')).toBe('low');
    });

    it('defaults to medium for ambiguous text', () => {
      expect(detectUrgency('Some community members have concerns')).toBe('medium');
    });
  });
});
