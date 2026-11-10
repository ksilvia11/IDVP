const express = require('express');
const multer = require('multer');
const loginCheck = require('../src/checkLogin');

const router = express.Router();
//kontrollin sisselogimist
router.use(loginCheck.isLogin);

//kasutatavad kontrollerid
const {
	galleryGet
	} = require('../controllers/galleryPhotoControllers');

router.route('/').get(galleryGet);


//moodul
module.exports = router;