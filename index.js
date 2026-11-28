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



//Eesti filmi marsuudid
const eestiFilmRouter = require('./routes/eestifilmRoutes');
app.use('/eestifilm', eestiFilmRouter);

	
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