const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const sharp = require('sharp');
const validator = require('validator');

//@description home page for uploading news
//@route GET /addnews
//@access public

const addnewsPage = (req, res) => {
	res.render('addnews', { userName: req.session.userName });
}; 

//@description home page for uploading news
//@route GET /addnews
//@access public


const addnewsPagePost = async (req, res) => {
	const userName = req.session.userName;
	//console.log(req.file);
	//console.log(req.body);
	let conn;
	try {
		//genereerime oma failinime
		const fileName = 'vp_' + Date.now() + '.jpg';
		

		const newsphotoOriginalPath = process.env.NEWS.UPLOAD_ORIGINAL_PATH
		const newsphotoResizedPath = process.env.NEWS.UPLOAD_RESIZED_PATH
		await fs.rename(req.file.path, origPath + fileName);
		//await fs.rename(req.file.path, req.file.destination + fileName);
		//pildi väiksemaks muutmine
		await sharp(origPath + fileName).resize(800, 600).composite([{ input: './public/gallery/vp_logo_small.png', gravity: 'southeast' }]).jpeg({quality: 90})
			.toFile(normalPath + fileName);
		//await sharp(req.file.destination + fileName).resize(800, 600).jpeg({quality:90}).toFile('./public/gallery/normal/' + fileName);
		//teeme ka pisipildi
		await sharp(origPath + fileName).resize(100, 100).jpeg({quality: 90}).toFile('./public/gallery/thumbs/' + fileName);
		//await sharp(req.file.destination + fileName).resize(100, 100).jpeg({quality: 90}).toFile('./public/gallery/thumbs/' + fileName);
		let sqlReq = 'INSERT INTO newsphoto (filename, origname, alttext, privacy, userid) VALUES (?,?,?,?,?)';
		let sqlReq = 'INSERT INTO newsphoto (news_title, news_text, newsphoto_id, privacy, userid) VALUES (?,?,?,?,?)'; //prgu ei pane expire_date aga võibolla on vaja. eelnevalt ei ole märkinud created ja deleted
		
		const userId = req.session.userId;
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			
		});
		const [result] = await conn.execute(sqlReq, [fileName, req.file.originalname, req.body.altInput, req.body.privacyInput, userId]);
		console.log('Salvestati foto kirje id: ' + result.insertId);
		res.render('addnews', { userName: userName });
	}
	catch (err) {
		console.log('Viga: ' + err);
		res.render('addnews', { userName: userName });
		
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
}; 

module.exports = {
	addnewsPage,
	addnewsPagePost
}