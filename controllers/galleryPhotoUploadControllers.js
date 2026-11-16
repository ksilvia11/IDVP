const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const sharp = require('sharp');

//@description home page for uploading pictures
//@route GET /galleryPhotoUpload
//@access public

const galleryPhotoUpload = (req, res) => {
	res.render('galleryphotoupload', { userName: req.session.userName });
}; 

//@description home page for uploading pictures
//@route GET /galleryPhotoUpload
//@access public


const galleryPhotoUploadPost = async (req, res) => {
	const userName = req.session.userName;
	//console.log(req.file);
	//console.log(req.body);
	let conn;
	try {
		//genereerime oma failinime
		const fileName = 'vp_' + Date.now() + '.jpg';
		
		const origPath = process.env.UPLOAD_ORIGINAL_PATH || './public/gallery/orig/';
		const normalPath = process.env.UPLOAD_RESIZED_PATH || './public/gallery/normal/';
		const thumbPath = process.env.UPLOAD_THUMBNAIL_PATH || './public/gallery/thumbs/';
		
		await fs.rename(req.file.path, origPath + fileName);
		//await fs.rename(req.file.path, req.file.destination + fileName);
		//pildi väiksemaks muutmine
		await sharp(origPath + fileName).resize(800, 600).composite([{ input: './public/gallery/vp_logo_small.png', gravity: 'southeast' }]).jpeg({quality: 90})
			.toFile(normalPath + fileName);
		//await sharp(req.file.destination + fileName).resize(800, 600).jpeg({quality:90}).toFile('./public/gallery/normal/' + fileName);
		//teeme ka pisipildi
		await sharp(origPath + fileName).resize(100, 100).jpeg({quality: 90}).toFile('./public/gallery/thumbs/' + fileName);
		//await sharp(req.file.destination + fileName).resize(100, 100).jpeg({quality: 90}).toFile('./public/gallery/thumbs/' + fileName);
		let sqlReq = 'INSERT INTO galleryphotos (filename, origname, alttext, privacy, userid) VALUES (?,?,?,?,?)';
		//const userId = 1; //see on ajutine, kuni teeme kasutajakontod ja sisselogimise
		const userId = req.session.userId;
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			
		});
		const [result] = await conn.execute(sqlReq, [fileName, req.file.originalname, req.body.altInput, req.body.privacyInput, userId]);
		console.log('Salvestati foto kirje id: ' + result.insertId);
		res.render('galleryphotoupload', { userName: userName });
	}
	catch (err) {
		console.log('Viga: ' + err);
		res.render('galleryphotoupload', { userName: userName });
		
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
}; 

module.exports = {
	galleryPhotoUpload,
	galleryPhotoUploadPost
}