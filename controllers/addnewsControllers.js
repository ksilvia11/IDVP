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
//@route POST /addnews
//@access public


const addnewsPagePost = async (req, res) => {
	const userName = req.session.userName;
	const userId = req.session.userId;
	//console.log(req.file);
	//console.log(req.body);
	let conn;
	const title = validator.escape(req.body.titleInput);
	const content = validator.escape(req.body.contentInput);
	const expire = req.body.expireInput;
	
	//aegumis kuupäev automaatselt 7
	if (!expire) {
		const defaultExpire = new Date();
		defaultExpire.setDate(defaultExpire.getDate() + 7);
		expire = defaultExpire.toISOString().split('T')[0];
	}
	
	//kontrollime, kas kõik oluline on olemas:
	if(!title || !content){
		notice = 'Andmeid on puudu või miski pole korrektne!';
		return res.render('addnews_upload', {notice: notice, userName: userName})
	}
	
	try {
		
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});

		let photoId = null;
		if (req.file){
		//genereerime oma failinime
			const fileName = 'newsvp_' + Date.now() + '.jpg';
			const uploadOriginalPath = process.env.NEWS_UPLOAD_ORIGINAL_PATH;
			const uploadResizedPath = process.env.NEWS_UPLOAD_RESIZED_PATH;
			const privacy = req.body.privacyInput || 1;
			await fs.rename(req.file.path, uploadOriginalPath + fileName);

		//const newsphotoOriginalPath = process.env.NEWS.UPLOAD_ORIGINAL_PATH
		//const newsphotoResizedPath = process.env.NEWS.UPLOAD_RESIZED_PATH
		//await fs.rename(req.file.path, req.riledestination + fileName);
		//await fs.rename(req.file.path, req.file.destination + fileName);
		//pildi väiksemaks muutmine
			await sharp(uploadOriginalPath + fileName).resize(400, 300).composite([{ input: './public/gallery/vp_logo_small.png', gravity: 'southeast' }]).jpeg({quality: 90})
			.toFile(uploadResizedPath + fileName);
		
		// Salvesta pilt andmebaasi tabelisse newsphoto
			let sqlPhoto = 'INSERT INTO newsphoto (filename, origname, alttext, privacy, userid) VALUES (?, ?, ?, ?, ?)';
			const [photoResult] = await conn.execute(sqlPhoto, [
				fileName, 
				req.file.originalname, 
				req.body.altInput || '', 
				privacy,
				userId
			]);
			photoId = photoResult.insertId;
		}
		// Salvesta uudis tabelisse news
		let sqlNews = 'INSERT INTO news (news_title, news_text, newsphoto_id, newsphoto_alttext, privacy, userid, expire_date) VALUES (?, ?, ?, ?, ?, ?, ?)';
		const [newsResult] = await conn.execute(sqlNews, [
			title, 
			content, 
			photoId,
			req.body.altInput || '',
			1,
			userId, 
			expire
		]);
		
		console.log('Salvestati ' + result.insertId);
		res.render('addnews', { notice: 'Uudis edukalt lisatud!', userName: userName });
	}
	catch (err) {
		console.log('Viga: ' + err);
		res.render('addnews', { notice: 'Tekkis vigaandmete salvestamisel!', userName: userName });
		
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