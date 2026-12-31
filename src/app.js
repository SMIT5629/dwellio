require("dotenv").config();
const express = require("express");
const connectDB = require("./config/connectDB");
const path = require("path");
const morgan = require("morgan");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressErrors");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
require("./config/passport");

const listingsRoutes = require("./routes/listing.route");
const reviewsRoutes = require("./routes/review.route");
const userRoutes = require("./routes/user.route");
const otherRoutes = require("./routes/others.route");
const bookingRoutes = require("./routes/booking.route");
const wishlistRoutes = require("./routes/wishlist.route");
const adminRoutes = require("./routes/admin.route");

const app = express();

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(cookieParser(process.env.COOKIE_SECRET || "secratecode21"));

const sessionOption = {
    secret: process.env.SESSION_SECRET || "mysupersrceratecode",
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        sameSite: "lax",
    },
};

app.use(session(sessionOption));
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// database connection
connectDB();

// expose template locals
app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user || null;
    res.locals.currentPath = req.path;
    res.locals.wishlistIds = new Set(
        req.user && Array.isArray(req.user.wishlist)
            ? req.user.wishlist.map((id) => String(id))
            : []
    );
    next();
});

// routes
app.get("/", (req, res) => {
    res.render("home");
});
app.use("/listings", listingsRoutes);
app.use("/listings/:id/reviews", reviewsRoutes);
app.use("/wishlist", wishlistRoutes);
app.use("/admin", adminRoutes);
app.use("/", bookingRoutes);
app.use("/", userRoutes);
app.use("/", otherRoutes);

// 404 handler
app.use((req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

// global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    const { statusCode = 500, message = "Something went Wrong!" } = err;
    res.status(statusCode).render("error.ejs", { err: { statusCode, message } });
});

module.exports = app;
