import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { asyncHandler as h } from '../middleware/error.middleware';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/users.controller';
import * as skills from '../controllers/skills.controller';
import * as connections from '../controllers/connections.controller';
import * as convos from '../controllers/conversations.controller';
import * as agreements from '../controllers/agreements.controller';
import * as reviews from '../controllers/reviews.controller';

const router = Router();
const authed = h(requireAuth);

router.post('/auth/register', h(auth.register));
router.post('/auth/discard-unverified', h(auth.discardUnverified));
router.post('/auth/send-verification', h(auth.sendVerification));

router.get('/skills', authed, h(skills.listSkills));
router.get('/users/me', authed, h(users.getMe));
router.put('/users/me', authed, h(users.updateMe));
router.delete('/users/me', authed, h(users.deleteMe));
router.get('/users/search', authed, h(users.searchProviders));
router.post('/users/me/skills', authed, h(skills.addUserSkill));
router.get('/users/me/skills', authed, h(skills.getMySkills));
router.get('/users/:userId', authed, h(users.getPublicProfile));

router.post('/connections', authed, h(connections.createConnection));
router.get('/connections', authed, h(connections.listConnections));
router.patch('/connections/:id', authed, h(connections.respondToConnection));

router.get('/conversations', authed, h(convos.listConversations));
router.get('/conversations/:conversationId', authed, h(convos.getConversation));
router.get('/conversations/:conversationId/messages', authed, h(convos.getMessages));
router.post('/conversations/:conversationId/messages', authed, h(convos.sendMessage));
router.post('/conversations/:conversationId/read', authed, h(convos.markRead));

router.post('/agreements', authed, h(agreements.createAgreement));
router.get('/agreements/:id', authed, h(agreements.getAgreement));
router.patch('/agreements/:id', authed, h(agreements.updateAgreementStatus));
router.post('/agreements/:agreementId/reviews', authed, h(reviews.createReview));

export default router;
