const express = require("express");
const connectDB = require("./config/connectDB");
const dotenv = require("dotenv")
const Listing = require("./models/listing.model")
const path = require("path")

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"))

// middlewares
app.use(express.json());
dotenv.config();

//databse connnection
connectDB();


app.get("/listings", async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
});
app.get("/listings/:id", async (req, res) => {
    let{id}= req.params;
    const listing = await Listing.findById(id);
    res.render("listings/show", { listing });
});
// app.get("/listings/:id", async (req, res) => {
//   let { id } = req.params;
//   const listing = await Listing.findById(id);
//   res.render("listings/show.ejs", { listing });
// });
app.get("/", (req, res) => {
    res.send("to swagat hai bhai");
});

app.post


module.exports = app;
