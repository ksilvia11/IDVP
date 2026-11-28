const mysql = require('mysql2/promise');

//@description home page for viewing photos
//@route GET /galleryPhoto
//@access private

const galleryHome = (req, res) => {
	res.redirect('/galleryPhoto/1');
};

//@description home page for viewing photos
//@route GET /galleryPhoto/:page
//@access private

const galleryGet = async (req, res) => {
	const userName = req.session.userName;
	let conn;
	//võtan lehekülje väärtuse täisarvuna (int) parameetri page
	let page = parseInt (req.params.page); 
	const limit = 5;
	let skip = 0;
	//kas lk väärtus on üldse arv ja ega ta liiga väike ei ole
	if(page < 1 || isNaN(page)){
		page = 1;
	}
	
	try {
		const privacy = 2;
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		//uurin palju galeriisse sobivaid pilte on
		let sqlReq = 'SELECT count(id) AS photos FROM galleryphotos WHERE privacy >= ? AND deleted IS NULL';
		const [countResult] = await conn.execute(sqlReq, [privacy]);
		const photoCount = countResult[0].photos;
		//kas lk number on liiga suur
		if((page - 1) * limit >= photoCount){
			page = Math.max(1, Math.ceil(photoCount / limit));
		}
		//fikseerime, palju pilte tuleb vahele jäta
		skip = (page - 1) * limit;
		
		sqlReq = 'SELECT id, filename, alttext FROM galleryphotos WHERE privacy >= ? AND deleted IS NULL LIMIT ?, ?';
		const [photos] = await conn.execute(sqlReq, [privacy, skip, limit]);
		let galleryData = [];
		for (let i = 0; i < photos.length; i ++){
			let altTtext = "Galeriipilt";
			if(photos[i].alttext != ""){
				altText = photos[i].alttext;
			}
			galleryData.push({id: photos[i].id, src: photos[i].filename, alt: altText});
		}
		
		//navigatsiooni lingid
		let galleryLinks;
		//tagasi liikumise link
		if(page === 1){
			galleryLinks = 'Eelmine leht &nbsp;&nbsp;&nbsp;| &nbsp;&nbsp;&nbsp;';
		} else {
			galleryLinks = `<a href="/galleryPhoto/${page - 1}">Eelmine leht</a> &nbsp;&nbsp;&nbsp;| &nbsp;&nbsp;&nbsp;`
		}
		//järgmisele lehele liikumine
		if(page * limit >= photoCount){
			galleryLinks += 'Järgmine leht';
		} else {
			galleryLinks += `<a href="/galleryPhoto/${page + 1}">Järgmine leht</a>`
		}
		
		res.render('galleryphoto', {userName: req.session.userName, galleryData: galleryData, imagehref: process.env.GALLERY_THUMBNAIL, links: galleryLinks});
	}
	catch (err) {
		console.log('Viga: ' + err);
		galleryLinks = 'Eelmine leht &nbsp;&nbsp;&nbsp;| &nbsp;&nbsp;&nbsp; Järgmine leht';
		res.render('galleryphoto', {userName: req.session.userName, galleryData: [], imagehref: process.env.GALLERY_THUMBNAIL, links: galleryLinks});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
};

module.exports = {
	galleryHome,
    galleryGet
};