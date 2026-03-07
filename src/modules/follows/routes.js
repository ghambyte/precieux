const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

router.use(authenticate);

// Follow/unfollow
router.post('/:id/follow', controller.followUser);
router.delete('/:id/follow', controller.unfollowUser);

// Check follow status
router.get('/:id/is-following', controller.checkFollow);

// Get followers/following lists
router.get('/:id/followers', controller.getFollowers);
router.get('/:id/following', controller.getFollowing);
router.get('/:id/followers/count', controller.getFollowersCount);

module.exports = router;
