-- These categories describe the enquiry. The only offer is practice with feedback.
INSERT INTO company_knowledge
  (id, name, description, audience, benefits, wording, cta, url, webpage, active, verified, valid_from)
SELECT id, name, description, audience, benefits, wording, cta,
  'https://www.evolvingtheconversation.com/', 'https://www.evolvingtheconversation.com/', true, true, current_date
FROM (VALUES
  ('kids', 'English for children and teens', 'Discuss the learner’s needs with a parent or guardian.',
    'Parents and guardians', 'Clarify goals and current English level',
    'a conversation about your child’s English goals', 'What would your child like to practice in English?'),
  ('general', 'General English', 'Conversational English practice with feedback.',
    'English learners', 'Practice everyday conversations',
    'conversation-based English practice with feedback', 'What would you like to practice first?'),
  ('exams', 'English exam preparation', 'Discuss speaking goals for an English exam.',
    'Exam candidates', 'Focus speaking practice on exam goals',
    'speaking practice with feedback', 'Which exam are you preparing for, and what would you like to practice?')
) AS services(id, name, description, audience, benefits, wording, cta)
ON CONFLICT (id) DO NOTHING;

-- Keep edited references and replace only the retired service paths.
UPDATE company_knowledge SET webpage = 'https://www.evolvingtheconversation.com/'
WHERE webpage IN ('https://www.evolvingtheconversation.com/professionals',
                  'https://www.evolvingtheconversation.com/companies',
                  'https://www.evolvingtheconversation.com/companies/program');
