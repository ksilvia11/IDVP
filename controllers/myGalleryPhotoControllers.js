const mysql = require('mysql2/promise');

//@description home page for viewing photos
//@route GET /myGalleryPhoto
//@access public

const myGalleryGet = async (req, res) => {
	//et iga konto näeb ainult enda postitusi
	const userId = req.session.userId;
	const userName = req.session.userName;
	
	if (!userId) {
		return res.redirect('/signin'); // kui pole sisse logitud, suuna sisselogimisele
	}
	
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		
		// Päring fotodele, mille privaatsus on suurem või võrdne 2-ga
		const sql = 'SELECT filename, alttext, privacy FROM galleryphotos WHERE userid = ? ORDER BY id DESC';
		const [rows] = await conn.execute(sql, [userId]);
		
		res.render('mygalleryphoto', { photos: rows, userName: userName });
	} catch (err) {
		console.log('Viga galerii laadimisel: ' + err);
		res.render('mygalleryphoto', { photos: [], userName: userName });
	} finally {
		if (conn) await conn.end();
	}
};

module.exports = {
    myGalleryGet
};