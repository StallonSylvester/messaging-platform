const router = require('express').Router();
const controller = require('../controllers/messageController');
const validate = require('../middlewares/validateRequest');
const { createMessage } = require('../validations/messageValidation');
router.post('/', validate(createMessage), controller.create);
router.get('/:messageId', controller.getById);
module.exports = router;
