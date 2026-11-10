const express = require('express');
const multer = require('multer');
const loginCheck = require('../src/checkLogin');

const router = express.Router();
//kontrollin sisselogimist
router.use(loginCheck.isLogin);

//kasutatavad kontrollerid
const {
	myGalleryGet
	} = require('../controllers/myGalleryPhotoControllers');

router.route('/').get(myGalleryGet);


//moodul
module.exports = router;