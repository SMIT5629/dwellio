const express = require("express");
const connectDB = require("./config/connectDB");
const dotenv = require("dotenv");
const Listing = require("./models/listing.model");
const path = require("path");
const morgan = require("morgan");

dotenv.config();

const app = express();

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true })); 
app.use(morgan("dev"));

// database connection
connectDB();

app.get("/", (req, res) => {
    res.send("to swagat hai bhai");
});

app.get("/listings", async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
});

app.get("/listings/new", (req, res) => {
    res.render("listings/new");
});

app.get("/listings/:id", async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/show", { listing });
});


app.post("/listings", async (req, res) => {
    const newListing = new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
});

module.exports = app;
