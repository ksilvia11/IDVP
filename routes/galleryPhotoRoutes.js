const express = require('express');
const multer = require('multer');
const loginCheck = require('../src/checkLogin');

const router = express.Router();
//kontrollin sisselogimist
router.use(loginCheck.isLogin);

//kasutatavad kontrollerid
const {
	galleryHome,
	galleryGet
	} = require('../controllers/galleryPhotoControllers');

router.route('/').get(galleryHome);

router.route('/:page').get(galleryGet)

//router.route('/my').get(myGalleryPage);


//moodul
module.exports = router;