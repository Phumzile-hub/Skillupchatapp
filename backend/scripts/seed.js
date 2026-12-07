// Demo data: providers in every skill area, learners, chats, completed services
// and reviews, so the app looks alive.
//
//   npm run seed           add (or refresh) the demo data
//   npm run seed:remove    remove all demo data
//
// Demo people are database-only profiles (firebase_uid starts with "seed:"),
// so they cannot log in and no emails are ever sent to them.
require('dotenv').config();
const { Client } = require('pg');

const DOMAIN = 'demo.skillupchat.test';

// ---------------------------------------------------------------------------
// Providers: [name, city, bio, category, skills[[skill, years, level, about]]]
// ---------------------------------------------------------------------------
const PROVIDERS = [
  // Programming
  ['Thabo Mokoena', 'Johannesburg', 'Full-stack developer who loves turning beginners into builders.', 'Programming', [
    ['Python', 8, 'Expert', 'From first script to web apps and automation.'],
    ['JavaScript', 6, 'Advanced', 'Modern JS, React basics and debugging habits.'],
  ]],
  ['Aisha Patel', 'Cape Town', 'Mobile developer and patient mentor for career switchers.', 'Programming', [
    ['React Native', 5, 'Advanced', 'Build and publish your first mobile app.'],
    ['Git & GitHub', 7, 'Expert', 'Branches, pull requests and teamwork without fear.'],
  ]],
  ['Sipho Dlamini', 'Durban', 'Data analyst. I make SQL and spreadsheets feel easy.', 'Programming', [
    ['SQL', 6, 'Expert', 'Queries, joins and reports from real data.'],
    ['Excel for Data', 9, 'Expert', 'Formulas, pivot tables and dashboards.'],
  ]],
  // Languages
  ['Nomvula Zulu', 'Pietermaritzburg', 'isiZulu teacher with a focus on everyday conversation.', 'Languages', [
    ['isiZulu', 12, 'Expert', 'Greetings to full conversations, with culture notes.'],
  ]],
  ['Pierre Dubois', 'Stellenbosch', 'French tutor. Exams, travel or business, at your pace.', 'Languages', [
    ['French', 10, 'Expert', 'DELF prep, grammar and speaking practice.'],
    ['Spanish', 4, 'Intermediate', 'Beginner Spanish for travel.'],
  ]],
  ['Lerato Molefe', 'Pretoria', 'Afrikaans and Sesotho tutor for school learners and adults.', 'Languages', [
    ['Afrikaans', 9, 'Expert', 'School support and conversation.'],
    ['Sesotho', 15, 'Expert', 'Speaking and reading for beginners.'],
  ]],
  // Music
  ['Kagiso Sithole', 'Soweto', 'Session guitarist and teacher. Learn the songs you love.', 'Music', [
    ['Guitar', 11, 'Expert', 'Acoustic and electric, chords to solos.'],
    ['Music Theory', 8, 'Advanced', 'Read music and understand what you play.'],
  ]],
  ['Grace Naidoo', 'Durban', 'Classically trained pianist and vocal coach.', 'Music', [
    ['Piano', 14, 'Expert', 'Beginners to Grade 8, classical and pop.'],
    ['Singing', 9, 'Advanced', 'Breathing, pitch and confidence.'],
  ]],
  ['DJ Bongani Khumalo', 'Johannesburg', 'Amapiano DJ and producer. Beats from scratch.', 'Music', [
    ['Music Production', 7, 'Advanced', 'FL Studio, beat making and mixing.'],
    ['DJing', 10, 'Expert', 'Beat matching, transitions and live sets.'],
  ]],
  // Design
  ['Zanele Mthembu', 'Cape Town', 'Brand designer. I help small businesses look professional.', 'Design', [
    ['Graphic Design', 8, 'Expert', 'Logos, posters and social media graphics.'],
    ['Canva', 5, 'Expert', 'Fast, beautiful designs without expensive software.'],
  ]],
  ['Michael van der Merwe', 'Port Elizabeth', 'Product designer who teaches clear, user-friendly design.', 'Design', [
    ['UI/UX Design', 6, 'Advanced', 'Figma, wireframes and usability basics.'],
  ]],
  ['Fatima Hendricks', 'Cape Town', 'Photographer and photo editor for portraits and products.', 'Photography', [
    ['Photography', 10, 'Expert', 'Camera settings, light and composition.'],
    ['Photo Editing', 8, 'Advanced', 'Lightroom and phone editing.'],
  ]],
  // Mathematics
  ['Dr. Themba Ngcobo', 'Pretoria', 'Maths lecturer. Matric and first-year maths made clear.', 'Mathematics', [
    ['Matric Mathematics', 15, 'Expert', 'Algebra, calculus and exam technique.'],
    ['Statistics', 10, 'Expert', 'Probability and data for university courses.'],
  ]],
  ['Priya Govender', 'Durban', 'Patient tutor for primary and high school maths.', 'Mathematics', [
    ['Mathematics Tutoring', 7, 'Advanced', 'Grades 4 to 12, building confidence step by step.'],
    ['Physical Sciences', 5, 'Advanced', 'Physics and chemistry for Grades 10 to 12.'],
  ]],
  // Business
  ['Busisiwe Nkosi', 'Johannesburg', 'Chartered accountant helping small businesses get organised.', 'Business', [
    ['Bookkeeping', 12, 'Expert', 'Invoices, expenses and simple monthly books.'],
    ['Small Business Finance', 10, 'Expert', 'Cash flow, pricing and SARS basics.'],
  ]],
  ['Jason Pillay', 'Durban', 'Digital marketer. Grow your brand on social media.', 'Business', [
    ['Digital Marketing', 7, 'Expert', 'Instagram, Facebook ads and content plans.'],
    ['Public Speaking', 6, 'Advanced', 'Pitch, present and speak with confidence.'],
  ]],
  ['Naledi Mahlangu', 'Pretoria', 'CV writer and career coach for graduates.', 'Business', [
    ['CV Writing', 8, 'Expert', 'CVs and cover letters that get interviews.'],
    ['Interview Coaching', 6, 'Advanced', 'Practice interviews with honest feedback.'],
  ]],
  // Fitness
  ['Lwazi Mabuza', 'Johannesburg', 'Personal trainer. Strength, fat loss and healthy habits.', 'Fitness', [
    ['Personal Training', 9, 'Expert', 'Home or gym programmes for any level.'],
    ['Nutrition Basics', 6, 'Advanced', 'Simple, affordable healthy eating.'],
  ]],
  ['Chloe Adams', 'Cape Town', 'Yoga and pilates instructor for stress relief and mobility.', 'Fitness', [
    ['Yoga', 8, 'Expert', 'Beginner-friendly flows and breathing.'],
    ['Pilates', 5, 'Advanced', 'Core strength and posture.'],
  ]],
  ['Mandla Shabalala', 'Durban', 'Former boxer and running coach.', 'Fitness', [
    ['Boxing', 12, 'Expert', 'Technique, fitness and self-confidence.'],
    ['Running Coaching', 7, 'Advanced', 'From couch to 10K and beyond.'],
  ]],
  // Cooking
  ['Mama Thandi Radebe', 'Soweto', 'Home cook sharing traditional South African recipes.', 'Cooking', [
    ['Traditional SA Cooking', 25, 'Expert', 'Umngqusho, pap, chakalaka and Sunday lunch.'],
    ['Baking', 15, 'Expert', 'Breads, scones and celebration cakes.'],
  ]],
  ['Ravi Moodley', 'Durban', 'Chef teaching Durban curries and spice blending.', 'Cooking', [
    ['Indian Cooking', 13, 'Expert', 'Bunny chow, curries and rotis.'],
  ]],
  // Writing
  ['Ayanda Cele', 'East London', 'Journalist and editor. Write clearly and confidently.', 'Writing', [
    ['Creative Writing', 9, 'Expert', 'Short stories, poetry and finding your voice.'],
    ['Essay Writing', 8, 'Expert', 'Structure and argument for school and university.'],
  ]],
  // Technology
  ['Kevin Botha', 'Bloemfontein', 'IT technician. Fix, secure and understand your devices.', 'Technology', [
    ['Computer Repair', 11, 'Expert', 'Speed up, clean up and repair PCs and laptops.'],
    ['Cyber Security Basics', 6, 'Advanced', 'Passwords, scams and staying safe online.'],
  ]],
];

// People who mostly learn (they buy services and leave reviews).
const LEARNERS = [
  ['Siyabonga Ntuli', 'Johannesburg', 'Matric learner working towards engineering.'],
  ['Emma Williams', 'Cape Town', 'Marketing student learning new skills on weekends.'],
  ['Karabo Letsoalo', 'Polokwane', 'Small business owner growing my bakery.'],
  ['Yusuf Ebrahim', 'Durban', 'Career switcher learning to code.'],
  ['Palesa Moloi', 'Bloemfontein', 'Nurse who loves music and fitness.'],
  ['Andile Mkhize', 'Pietermaritzburg', 'University student, always curious.'],
  ['Jessica Fourie', 'Pretoria', 'New mom picking up hobbies again.'],
  ['Tshepo Maseko', 'Soweto', 'Aspiring DJ and producer.'],
];

const REVIEW_TEXT = {
  5: ['Excellent teacher, explained everything clearly.', 'Amazing session, I learned so much!', 'Very patient and professional. Highly recommend.', 'Best lesson I have had. Booking again!'],
  4: ['Great session, very helpful.', 'Good teacher, would book again.', 'Clear and friendly, learned a lot.'],
  3: ['Good content, but we ran a bit over time.'],
};
const CHAT = [
  ['learner', 'Hi! I saw your profile. Do you have time for a lesson this week?'],
  ['provider', 'Hi there! Yes, I am free on Saturday morning. What would you like to focus on?'],
  ['learner', 'The basics, I am a complete beginner.'],
  ['provider', 'Perfect, we will start from the beginning. I will send an agreement now.'],
  ['learner', 'Thank you so much, that was really helpful!'],
];

// Small deterministic random generator so every run gives the same data.
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
const daysAgo = (d, h = 10) => new Date(Date.now() - d * 86400000 - h * 3600000);

async function removeDemo(db) {
  // Conversations that include a demo person go first (members cascade).
  await db.query(`DELETE FROM conversations WHERE conversation_id IN (
    SELECT cm.conversation_id FROM conversation_members cm
    JOIN users u ON u.user_id = cm.user_id WHERE u.firebase_uid LIKE 'seed:%')`);
  const r = await db.query(`DELETE FROM users WHERE firebase_uid LIKE 'seed:%'`);
  return r.rowCount;
}

async function addUser(db, name, city, bio) {
  const { rows } = await db.query(
    `INSERT INTO users (firebase_uid, email, full_name, created_at) VALUES ($1, $2, $3, $4) RETURNING user_id`,
    [`seed:${slug(name)}`, `${slug(name)}@${DOMAIN}`, name, daysAgo(120 + Math.floor(rand() * 200))]
  );
  await db.query(`INSERT INTO profiles (user_id, bio, location) VALUES ($1, $2, $3)`, [rows[0].user_id, bio, city]);
  return rows[0].user_id;
}

async function addSkill(db, userId, category, [skill, years, level, about]) {
  const cat = await db.query(
    `INSERT INTO skill_categories (category_name) VALUES ($1)
     ON CONFLICT (category_name) DO UPDATE SET category_name = EXCLUDED.category_name RETURNING category_id`,
    [category]
  );
  const sk = await db.query(
    `INSERT INTO skills (skill_name, category_id) VALUES ($1, $2)
     ON CONFLICT (skill_name, category_id) DO UPDATE SET skill_name = EXCLUDED.skill_name RETURNING skill_id`,
    [skill, cat.rows[0].category_id]
  );
  await db.query(
    `INSERT INTO user_skills (user_id, skill_id, experience_years, proficiency, description) VALUES ($1, $2, $3, $4, $5)`,
    [userId, sk.rows[0].skill_id, years, level, about]
  );
}

/** A chat between a learner and a provider, with agreements in it. */
async function addRelationship(db, learner, provider, services) {
  const start = 10 + Math.floor(rand() * 80);
  await db.query(
    `INSERT INTO connections (requester_id, provider_id, status, created_at) VALUES ($1, $2, 'Accepted', $3)`,
    [learner.id, provider.id, daysAgo(start)]
  );
  const convo = await db.query(`INSERT INTO conversations (created_at, updated_at) VALUES ($1, $2) RETURNING conversation_id`, [daysAgo(start), daysAgo(start - 3)]);
  const cid = convo.rows[0].conversation_id;
  await db.query(`INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)`, [cid, learner.id, provider.id]);

  for (let i = 0; i < CHAT.length; i++) {
    const [who, text] = CHAT[i];
    const t = daysAgo(start - Math.floor(i / 2), 10 - i);
    await db.query(
      `INSERT INTO messages (conversation_id, sender_id, message_text, created_at, read_at) VALUES ($1, $2, $3, $4, $4)`,
      [cid, who === 'learner' ? learner.id : provider.id, text, t]
    );
  }

  for (const s of services) {
    const { rows } = await db.query(
      `INSERT INTO agreements (conversation_id, created_by, service_description, agreed_price, currency, duration_minutes, status, created_at)
       VALUES ($1, $2, $3, $4, 'ZAR', $5, $6, $7) RETURNING agreement_id`,
      [cid, provider.id, s.description, s.price, s.minutes, s.status, daysAgo(s.daysAgo)]
    );
    if (s.status === 'Completed') {
      await db.query(
        `INSERT INTO reviews (agreement_id, reviewer_id, reviewee_id, rating, comment, created_at) VALUES ($1, $2, $3, $4, $5, $6)`,
        [rows[0].agreement_id, learner.id, provider.id, s.rating, pick(REVIEW_TEXT[s.rating]), daysAgo(s.daysAgo - 1)]
      );
      if (rand() < 0.5) {
        await db.query(
          `INSERT INTO reviews (agreement_id, reviewer_id, reviewee_id, rating, comment, created_at) VALUES ($1, $2, $3, 5, $4, $5)`,
          [rows[0].agreement_id, provider.id, learner.id, 'Great learner, came prepared and asked good questions.', daysAgo(s.daysAgo - 1)]
        );
      }
    }
  }
  await db.query(`UPDATE conversations SET updated_at = $2 WHERE conversation_id = $1`, [cid, daysAgo(Math.max(1, start - 3))]);
}

(async () => {
  const url = process.env.DATABASE_URL;
  if (!url) { console.error('DATABASE_URL is not set in .env'); process.exit(1); }
  const db = new Client({ connectionString: url, ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined });
  await db.connect();
  try {
    await db.query('BEGIN');
    const removed = await removeDemo(db);
    if (process.argv.includes('--remove')) {
      await db.query('COMMIT');
      console.log(`Removed ${removed} demo people and their chats, services and reviews.`);
      return;
    }

    const providers = [];
    for (const [name, city, bio, category, skills] of PROVIDERS) {
      const id = await addUser(db, name, city, bio);
      for (const sk of skills) await addSkill(db, id, category, sk);
      providers.push({ id, name, skills });
    }
    const learners = [];
    for (const [name, city, bio] of LEARNERS) learners.push({ id: await addUser(db, name, city, bio), name });

    // Every provider has rendered services to 2 or 3 learners.
    let services = 0, reviews = 0;
    for (const p of providers) {
      const count = 2 + Math.floor(rand() * 2);
      const chosen = [...learners].sort(() => rand() - 0.5).slice(0, count);
      for (const l of chosen) {
        const skill = pick(p.skills)[0];
        const minutes = pick([60, 60, 90, 120]);
        const list = [
          { description: `${skill} lesson (${minutes} min)`, price: pick([150, 200, 250, 300, 350, 400, 450]), minutes, status: 'Completed', rating: pick([5, 5, 5, 4, 4, 3]), daysAgo: 5 + Math.floor(rand() * 60) },
        ];
        if (rand() < 0.5) list.push({ description: `Follow-up ${skill} session`, price: pick([200, 250, 300]), minutes: 60, status: 'Completed', rating: pick([5, 5, 4]), daysAgo: 2 + Math.floor(rand() * 20) });
        if (rand() < 0.3) list.push({ description: `Next ${skill} session`, price: 250, minutes: 60, status: pick(['Confirmed', 'Proposed']), daysAgo: 1 });
        await addRelationship(db, l, p, list);
        services += list.length;
        reviews += list.filter((s) => s.status === 'Completed').length;
      }
    }
    await db.query('COMMIT');
    console.log(`Added ${providers.length} providers and ${learners.length} learners, ${services} services (${reviews} completed with reviews).`);
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {});
    console.error('Seeding failed, nothing was changed:', e.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
