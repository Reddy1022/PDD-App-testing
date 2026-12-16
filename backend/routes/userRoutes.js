const express = require('express');
const {
  getProfile,
  updateProfile,
  exploreDevelopers,
  getDeveloperById,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/profile').get(getProfile).put(updateProfile);
router.get('/', exploreDevelopers);
router.get('/:id', getDeveloperById);

module.exports = router;
