const router = require('express').Router();
const controller = require('../controllers/webhookController');
const validate = require('../middlewares/validateRequest');
const schema = require('../validations/webhookValidation');
router.post('/provider', validate(schema), controller.receiveProviderEvent);
module.exports = router;
