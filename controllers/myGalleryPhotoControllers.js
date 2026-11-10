const mysql = require('mysql2/promise');

//@description home page for viewing photos
//@route GET /myGalleryPhoto
//@access public

const galleryGet = async (req, res) => {
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		
		// Päring fotodele, mille privaatsus on suurem või võrdne 2-ga
		const sql = 'SELECT filename, alttext FROM galleryphotos WHERE privacy = 1 ORDER BY id DESC, ';
		const [rows] = await conn.execute(sql, [2]);
		
		res.render('mygalleryphoto', { photos: rows });
	} catch (err) {
		console.log('Viga galerii laadimisel: ' + err);
		res.render('mygalleryphoto', { photos: [] });
	} finally {
		if (conn) await conn.end();
	}
};

module.exports = {
    myGalleryGet
};