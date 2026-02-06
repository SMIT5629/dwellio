const Listing = require("../models/listing.model");
const ExpressError = require("../utils/ExpressErrors");

//index
const index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
};

//render newform
const renderNewForm = (req, res) => {
    // if (!req.isAuthenticated()) {
    //     req.flash("error", "You are not logged in!");
    //     return res.redirect("/login");
    // }
    res.render("listings/new");
};

// show
const showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id)
        .populate("reviews")
        .populate("owner");

    if (!listing) {
        // throw new ExpressError(404, "Listing not found");
        req.flash("error", "listing you requested for does not exists");
        return res.redirect("/listings");
    }
    console.log(listing);
    res.render("listings/show", { listing });
};

//edit form
const renderEditForm = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
        // throw new ExpressError(404, "Listing not found");
        req.flash("error", "listing you requested for does not exists");
        return res.redirect("/listings");
    }

    res.render("listings/edit", { listing });
};

// create listing
const createListing = async (req, res) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Bad Request!");
    }

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id
    await newListing.save();
    req.flash("success", "New listing Created!");
    res.redirect("/listings");
};

//upadate listing
const updateListing = async (req, res) => {
    const { id } = req.params;

    const updated = await Listing.findByIdAndUpdate(
        id,
        { ...req.body.listing },
        { new: true },
    );

    if (!updated) {
        throw new ExpressError(404, "Listing not found");
    }
    req.flash("success", "Listing Updated!");
    res.redirect("/listings");
};

//delete listing
const deleteListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};

module.exports = {
    index,
    renderNewForm,
    showListing,
    renderEditForm,
    createListing,
    updateListing,
    deleteListing,
};
