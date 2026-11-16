const mysql = require('mysql2/promise');

//@description home page for viewing photos
//@route GET /galleryPhoto
//@access public

const galleryGet = async (req, res) => {
	const userName = req.session.userName;
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		
		// Päring fotodele, mille privaatsus on suurem või võrdne 2-ga
		const sql = 'SELECT filename, alttext FROM galleryphotos WHERE privacy >= ? AND deleted IS NULL ORDER BY id DESC';
		const [rows] = await conn.execute(sql, [2]);
		
		res.render('galleryphoto', { photos: rows, userName: userName });
	} catch (err) {
		console.log('Viga galerii laadimisel: ' + err);
		res.render('galleryphoto', { photos: [], userName: userName });
	} finally {
		if (conn) await conn.end();
	}
};

module.exports = {
    galleryGet
};