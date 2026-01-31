const express = require("express");
const connectDB = require("./config/connectDB");
const dotenv = require("dotenv");
const Listing = require("./models/listing.model");
const Review = require("./models/review.model");
const path = require("path");
const morgan = require("morgan");
const methodOverride = require("method-override")
const ejsMate = require("ejs-mate")
const wrapAsync = require("./utils/wrapAsync")
const ExpressError = require("./utils/ExpressErrors")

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

// database connection
connectDB();

//routes

app.get("/", wrapAsync(async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
}));

app.get("/listings", wrapAsync(async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
}));

app.get("/listings/new", (req, res) => {
    res.render("listings/new");
});

//show route
app.get("/listings/:id", wrapAsync(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).populate("reviews");
    res.render("listings/show", { listing });
}));

app.get("/listings/:id/edit", wrapAsync(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit", { listing });
}));

//create
app.post("/listings", wrapAsync(async (req, res, next) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Bad Request!")
    }
    const newListing = new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
}));

//delete listing
app.delete("/listings/:id", wrapAsync(async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id)
    res.redirect("/listings");
}))

//delete review
app.delete("/listings/:id/reviews/:reviewId", wrapAsync(async (req, res) => {
    const { id ,reviewId} = req.params;
    await Listing.findByIdAndUpdate(id,{$pull:{reviews:reviewId}})
    await Review.findByIdAndDelete(reviewId)
    res.redirect(`/listings/${id}`)
}))

//update listing
app.put("/listings/:id", wrapAsync(async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing })
    res.redirect("/listings")
}))

//create reviews
app.post("/listings/:id/reviews", wrapAsync(async (req, res) => {
    if (!req.body.review) {
        throw new ExpressError(400, "Bad Request!")
    }
    const listing = await Listing.findById(req.params.id);
    const newReview = new Review(req.body.review)

    listing.reviews.push(newReview)

    await newReview.save();
    await listing.save();
    console.log(newReview)
    res.redirect(`/listings/${listing._id}`)

}))

app.use((req, res, next) => {
    next(new ExpressError(404, " Page Not Found!"));
    res.status(statusCode).render("error.ejs", { err })
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went Wrong!" } = err;
    res.status(statusCode).render("error.ejs", { err })
})

module.exports = app;
