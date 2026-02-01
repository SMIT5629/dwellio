const express = require("express");
const connectDB = require("./config/connectDB");
const dotenv = require("dotenv");
const path = require("path");
const morgan = require("morgan"); //for logging
const methodOverride = require("method-override")
const ejsMate = require("ejs-mate")
const ExpressError = require("./utils/ExpressErrors")
const cookieParser = require('cookie-parser');
const session = require("express-session")
const flash = require("connect-flash") //for flash messages

const listingsRoutes = require("./routes/listing.route")
const reviewsRoutes = require("./routes/review.route")

dotenv.config();

const app = express();

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(methodOverride("_method"))
app.engine("ejs", ejsMate)
// app.use(express.static(path.join(__dirname,"../public")))
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(cookieParser("secratecode21"))

const sessionOption = {
    secrete: "mysupersrceratecode",
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true
    }
}

app.use(session(sessionOption));
app.use(flash())


// database connection
connectDB();

app.use((req, res, next) => {
    res.locals.success = req.flash("success")
    res.locals.error = req.flash("error")
    next();
});

//routes
app.get('/', (req, res) => {
    res.send(req.cookies)
});
app.use("/listings", listingsRoutes);
app.use("/listings/:id/reviews", reviewsRoutes);

app.use((req, res, next) => {
    next(new ExpressError(404, " Page Not Found!"));
    res.status(statusCode).render("error.ejs", { err })
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went Wrong!" } = err;
    res.status(statusCode).render("error.ejs", { err })
})

module.exports = app;
