const express = require('express');
const multer = require('multer');
const loginCheck = require('../src/checkLogin');

const router = express.Router();
//kontrollin sisselogimist
router.use(loginCheck.isLogin);


//kasutatavad kontrollerid
const {
	readnewsPage
	} = require('../controllers/readnewsControllers');

router.route('/').get(readnewsPage);



//moodul
module.exports = router;