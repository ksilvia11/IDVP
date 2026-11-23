const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const sharp = require('sharp');
const validator = require('validator');

//@desc page for viewing the news articles
//@route GET /readnews
//@access private

const readnewsPage = async (req, res) => {
	let conn; 
	try {
		const userId = req.session.userId;
		conn = await mysql.createConnection({
			host: process.env.DB_HOST, 
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		
		// Saame tänase kuupäeva formaadis YYYY-MM-DD
		const today = new Date().toISOString().split('T')[0];
		
		const sqlReq = 'SELECT news.news_title, news.news_text, news.created, newsphoto.filename, newsphoto.alttext, users.firstname, users.lastname FROM news LEFT JOIN newsphoto ON news.newsphoto_id = newsphoto.id JOIN users ON news.userid = users.id WHERE news.expire_date >= ? AND news.deleted IS NULL ORDER BY news.id DESC';
        const [uudised] = await conn.execute(sqlReq, [today]);

		res.render('readnews', { photoData: uudised, userName: req.session.userName });
	}
	catch (err) {
		console.log('Viga uudiste laadimisel: ' + err);
        res.render('readnews', { photoData: [], userName: req.session.userName });
	}
	finally {
		if(conn){
		await conn.end();
		}
	}
};

module.exports = {
	readnewsPage
};