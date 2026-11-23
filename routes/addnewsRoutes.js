const express = require('express');
const multer = require('multer');
const loginCheck = require('../src/checkLogin');

const router = express.Router();
//kontrollin sisselogimist
router.use(loginCheck.isLogin);

//seadistame multer vahevara (middleware) failide üleslaadimiseks
//määran üleslaadimise kataloogi
const upload = multer({dest: './public/gallery/orig/'});

//kasutatavad kontrollerid
const {
	addnewsPage,
	addnewsPagePost
	} = require('../controllers/addnewsControllers');

router.route('/').get(addnewsPage);

router.route('/').post(upload.single('photoInput'),addnewsPagePost);

//post osa suunatakse läbi vahevara - upload
//router.route('/').post(upload.single('photoInput'), galleryPhotoUploadPost);

//moodul
module.exports = router;