const express = require('express');
const fs = require ('fs').promises;
const textRef = "public/txt/vanasonad.txt";
const regtextRef = "public/txt/visits.txt";
const visits = require('./src/lastvisits');
//moodil andmebaasiga suhtlemiseks (koos async ehk ootamise osaga)
const mysql = require('mysql2/promise');
//moodul .env keskkonnamuutujate lugemiseks
require('dotenv').config();
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

const loginCheck = require('./src/checkLogin');
const dateTimeET = require("./src/dateTimeET");

const bodyparser = require('body-parser');
// + dateTimeET.day() + '</p>\n');
	//	res.write('\t<p>Kuu: ' + dateTimeET.date(1) + '</p>\n');
	//	res.write('\t<p>Kellaaeg: ' + dateTimeET.time() + '</p>\n');
	
	
//käivitan funktsiooni express() ja annan nimeks app
const app = express();
//mysql ses seadistused
const sessionStore = new MySQLStore({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASS,
	database: process.env.DB_NAME
});

//const sessionStore = new MySQLStore(options);



//võtame kasutusele ses halduri
app.use(session({
	secret: process.env.SES_SECRET,
	store: sessionStore,
	saveUninitialized: false,
	resave: false,
	cookie: {
		maxAge: 1000 * 60 * 60 * 1 //sessiooni küpsiste aegumisaeg
	}
}));
//määrame renderdusmootori: EJS
app.set('view engine', 'ejs');
//määrame avalikuna kasutatava kataloogi
app.use(express.static('public'));
//määrame vormide sisu parsimise, kui false siis ainult tekst
app.use(bodyparser.urlencoded({extended: true}));

//marsuudid
app.get('/', async (req,res)=>{
	const dayNow = dateTimeET.day();
	const dateNow = dateTimeET.date(1);
	const timeNow = dateTimeET.time();
	//res.send('Express.js veeb läkski käima"');
	//paneme ka siia sisse galleriipiltid
	let conn;
	let latestPhoto = null;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME
		});
		
		// SQL päring uusima avaliku foto leidmiseks (privacy = 3)
		const sql = 'SELECT filename, alttext FROM galleryphotos WHERE id = (SELECT MAX(id) FROM galleryphotos WHERE privacy = ? AND deleted IS NULL)';
		const [rows] = await conn.execute(sql, [3]);
		
		if (rows.length > 0 && rows[0].filename) {
			latestPhoto = {
				filename: rows[0].filename,
				alttext: rows[0].alttext || 'Uusim avalik foto'
			};
		}
	} catch (err) {
		console.log('Viga avalehe pildi laadimisel: ' + err);
	} finally {
		if (conn) await conn.end();
	}
	
	res.render('index', {dayNow: dayNow, dateNow: dateNow, timeNow: timeNow, latestPhoto: latestPhoto});
});


//sisselogitud kasutajate avaleht
app.get('/home', loginCheck.isLogin, async (req, res) => {
	let conn;
    try {
        conn = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            database: process.env.DB_NAME
        });

        const today = new Date().toISOString().split('T')[0];

        // Päring, mis võtab kõige viimase aegumata ja kustutamata uudise
        const sql = 'SELECT news.news_title, news.news_text, news.created, newsphoto.filename, newsphoto.alttext FROM news LEFT JOIN newsphoto ON news.newsphoto_id = newsphoto.id  WHERE news.expire_date >= ? AND news.deleted IS NULL ORDER BY news.id DESC LIMIT 1';

        const [rows] = await conn.execute(sql, [today]);
        const latestNews = rows.length > 0 ? rows[0] : null;

        res.render('home', { userName: req.session.userName, latestNews: latestNews });

    } catch (err) {
        console.log('Viga kodulehe uudise laadimisel: ' + err);
        res.render('home', { userName: req.session.userName, latestNews: null });
    } finally {
        if (conn) {
            await conn.end();
        }
    }
});
/* 	res.render('home', { userName: req.session.userName });
}); */

//sisselogitud kasutajate avaleht
app.get('/logout', (req, res) => {
	//hävitame sessiooni
	req.session.destroy();
	res.redirect('/');
});

app.get('/vanasona', async (req,res)=>{
	try {
		const data = await fs.readFile(textRef, "utf8");
		let folkWisdom = data.split(";");
		res.render('vanasona', {wisdom: folkWisdom[Math.round(Math.random() * (folkWisdom.length - 1))]});
	}
	catch (err) {
		console.log(err);
		res.render('vanasona', {wisdom: 'Kahjuks ei leidnud ühtegi vanasõna'});
	}
});

app.get('/kool', async (req, res)=>{
	res.render('kool');
});
//Registreerimis marsuut
const regvisitRouter = require('./routes/regvisitRoutes');
app.use('/', regvisitRouter);

/* app.get('/regvisit', (req,res)=>{
	res.render('regvisit');
	});
	
app.get('/lastvisit', async(req, res)=>{
	const data = await visits.visits();
	res.render('lastvisit', { splitVisit: data.split(",") });
});
	
app.post('/regvisit', async (req,res)=>{
	try {
		const visits = await fs.open(regtextRef, 'a');
		const timeNow = dateTimeET.time();
		const dateNow = dateTimeET.date(1);
		await visits.appendFile(dateNow + ',');
		await visits.appendFile(timeNow + ',');
		await visits.appendFile(req.body.inputName + ',');
		await visits.appendFile(req.body.inputDate + ',');
		await visits.appendFile(req.body.inputTime + ';\n');
		await visits.close();
		res.render('regvisit');
	}
	catch (err) {
		console.log(err);
		res.render('regvisit');
	}

	
}); */

//Eesti filmi marsuudid
const eestiFilmRouter = require('./routes/eestifilmRoutes');
app.use('/eestifilm', eestiFilmRouter);
	


/* app.get('/eestifilm', (req,res)=>{
	res.render('eestifilm');
}); */
	
/* app.get('/eestifilm/inimesed', async(req,res)=>{
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			
		});
		//defineerime SQL päringu
		let sqlReq = 'SELECT * FROM person';
		const [sqlRes] = await conn.execute(sqlReq);
		console.log(sqlRes);
		res.render('eestifilminimesed', {personList: sqlRes});
	}
	
	catch (err) {
		console.log('Andmebaasiga suhtlemise viga: ' + err);
		res.render('eestifilminimesed', {personList:[]});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
}); */
/* app.get('/eestifilm/inimesed_lisa', (req,res)=>{
	res.render('eestifilminimesed_lisa', {notice: 'Ootan sisestust!'});
}); */

/* app.post('/eestifilm/inimesed_lisa', async(req,res)=>{
	console.log(req.body);
	//kontrollime andmeid
	//sisestatud sünnikuupäev (tekst) teisendada kuupäevaks
	const bornDate = new Date(req.body.bornInput);
	const timeNow = new Date();
	if(!req.body.firstNameInput || !req.body.lastNameInput|| !req.body.bornInput || isNaN(bornDate.getTime()) || bornDate > timeNow){
		console.log("Andmed pole korrektsed!");
		return res.render('eestifilminimesed_lisa', {notice: 'Andmed on vigased!'});
	}
	let deceasedDate = null;
	if(req.body.deceasedInput !=''){
		deceasedDate = new Date(req.body.deceasedInput);
	}
	if(isNaN(deceacedDate.getTime()) || deceacedDate > bornDate){
		console.log('Surmakuupäev pole päris korras');
		return res.render('eestifilmiinimesed_add', {notice: 'Surmakuupäev pole päris korras!'});
	}
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			});
			let sqlReq = 'INSERT INTO person (first_name, last_name, born, deceased) VALUES (?,?,?,?)';
			let deceacedDate = null;
			if(req.body.deceasedInput !=''){
				deceacedDate = req.body.deceasedInput;
			}
			await conn.execute(sqlReq, [
				req.body.firstNameInput,
				req.body.lastNameInput,
				req.body.bornInput,
				deceasedDate
			]);
			res.render('eestifilminimesed_lisa', {notice: req.body.firstNameInput + ' ' +req.body.lastNameInput + 'Andmebaasi lisatud!'});
	}
	catch (err) {
	console.log('Viga andmebaasiga suhtlemisel: ' + err);
	res.render('eestifilminimesed_lisa', {notice: 'Tekkis viga, midagi ei salvestatud!'});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
}); */

/* app.get('/eestifilm/eestifilmfilmid', (req,res)=>{
	res.render('eestifilmfilmid');
});
	
app.get('/eestifilm/filmid', async(req,res)=>{
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			
		});
		//defineerime SQL päringu
		let sqlReq = 'SELECT * FROM movie ORDER BY title';
		const [sqlRes] = await conn.execute(sqlReq);
		console.log(sqlRes);
		res.render('eestifilmfilmid', {movieList: sqlRes});
	}
	
	catch (err) {
		console.log('Andmebaasiga suhtlemise viga: ' + err);
		res.render('eestifilmfilmid', {movieList:[]});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
});

app.post('/eestifilm/filmid_add', async(req,res)=>{
	console.log(req.body);
	//kontrollime andmeid
	res.render('eestifilmfilmid_add', {notice: 'ootan sisestust', movieTitle:null, releaseYear: null, duration: null, description: null});
});

app.get('/eestifilm/filmid_add', (req, res) => {
    res.render('eestifilmfilmid_add', {
        notice: 'Ootan sisestust!', 
        movieTitle: null, 
        releaseYear: null, 
        duration: null, 
        description: null
    });
});

app.post('/eestifilm/filmid_add', async (req, res)=>{
	const now = new Date();
	const year = Number(req.body.yearInput);
	const duration = Number(req.body.durationInput);

	if(!req.body.titleInput){
		return res.render('eestifilmfilmid_add', {notice: 'filmi pealkiri puudub', movieTitle: req.body.titleInput, releaseYear: req.body.yearInput, duration: req.body.durationInput, description: req.body.descriptionInput});
	}
	if(!Number.isInteger(year) || year < 1880 || year > now.getFullYear()){
		return res.render('eestifilmfilmid_add', {notice: 'valmimisaasta on vigane', movieTitle: req.body.titleInput, releaseYear: req.body.yearInput, duration: req.body.durationInput, description: req.body.descriptionInput});
	}
	if(!Number.isInteger(duration) || duration <= 0){
		return res.render('eestifilmfilmid_add', {notice: 'kestus on vigane', movieTitle: req.body.titleInput, releaseYear: req.body.yearInput, duration: req.body.durationInput, description: req.body.descriptionInput});
	}

	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
		});
		let sqlReq = 'INSERT INTO movie (title, release_year, duration_minutes, description) VALUES (?,?,?,?)';
		await conn.execute(sqlReq, [req.body.titleInput, year, duration, req.body.descriptionInput || null]);
		res.render('eestifilmfilmid_add', {notice: 'Andmed salvestati', movieTitle: null, releaseYear: null, duration: null, description: null});
	}
	catch (err){
		console.log('viga andmebaasiga suhtlemisel: ' + err);
		res.render('eestifilmfilmid_add', {notice: 'andmebaasi suhtlus nurjus', movieTitle: req.body.titleInput, releaseYear: req.body.yearInput, duration: req.body.durationInput, description: req.body.descriptionInput});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
});

app.get('/eestifilm/ametid_add', (req, res) => {
    res.render('eestifilmametid_add', {
        notice: 'Ootan sisestust!',
        professionName: null,
        description: null
    });
});
	
app.get('/eestifilm/ametid', async(req,res)=>{
	let conn;
	try {
		conn = await mysql.createConnection({
			host: process.env.DB_HOST,
			user: process.env.DB_USER,
			password: process.env.DB_PASS,
			database: process.env.DB_NAME,
			
		});
		//defineerime SQL päringu
		let sqlReq = 'SELECT * FROM profession ORDER by id';
		const [sqlRes] = await conn.execute(sqlReq);
		console.log(sqlRes);
		res.render('eestifilmametid', {professionList: sqlRes});
	}
	
	catch (err) {
		console.log('Andmebaasiga suhtlemise viga: ' + err);
		res.render('eestifilmametid', {professionList:[]});
	}
	finally {
		if(conn){
			await conn.end();
		}
	}
});

app.post('/eestifilm/ametid_add', async (req, res) => {
    // Kontrollime, kas ameti nimetus on olemas
    if (!req.body.nameInput) {
        return res.render('eestifilmametid_add', {
            notice: 'Ameti nimetus on puudu!',
            professionName: req.body.nameInput,
            description: req.body.descriptionInput
        });
    }

    let conn;
    try {
        conn = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            database: process.env.DB_NAME,
        });
        
        let sqlReq = 'INSERT INTO profession (title, description) VALUES (?, ?)';
        await conn.execute(sqlReq, [
            req.body.nameInput, 
            req.body.descriptionInput || null
        ]);
        
        res.render('eestifilmametid_add', {
            notice: 'Amet edukalt lisatud!',
            professionName: null,
            description: null
        });
    }
    catch (err) {
        console.log('Viga andmebaasiga suhtlemisel: ' + err);
        res.render('eestifilmametid_add', {
            notice: 'Andmebaasi salvestamine ebaõnnestus!',
            professionName: req.body.nameInput,
            description: req.body.descriptionInput
        });
    }
    finally {
        if (conn) {
            await conn.end();
        }
    }
}); */


	
//galeriipiltide üleslaadimine
const galleryPhotoUploadRouter = require('./routes/galleryPhotoUploadRoutes');
app.use('/galleryPhotoUpload', galleryPhotoUploadRouter);

//galleriipiltide vaatamine
const galleryPhotoRouter = require('./routes/galleryPhotoRoutes');
app.use('/galleryPhoto', galleryPhotoRouter);

//kasutajakonto loomine
const signupRouter = require('./routes/signupRoutes');
app.use('/signup', signupRouter);

//kasutajakonto sisselogimine
const signinRouter = require('./routes/signinRoutes');
app.use('/signin', signinRouter);

//isiklik pildigalerii
const myGalleryPhotoRouter = require('./routes/myGalleryPhotoRoutes');
app.use('/mygalleryphoto', loginCheck.isLogin, myGalleryPhotoRouter);

//uudiste üleslaadimine
const addnewsRouter = require('./routes/addnewsRoutes');
app.use('/addnews', addnewsRouter);

//uudiste üleslaadimine
const readnewsRouter = require('./routes/readnewsRoutes');
app.use('/readnews', readnewsRouter);

app.listen(5213);