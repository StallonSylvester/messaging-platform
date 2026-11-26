const router = require('express').Router();
const controller = require('../controllers/messageController');
const validate = require('../middlewares/validateRequest');
const { listMessages } = require('../validations/messageValidation');
router.get('/:conversationId/messages', validate(listMessages, 'query'), controller.listConversation);
module.exports = router;
