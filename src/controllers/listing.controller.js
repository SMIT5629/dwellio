const Listing = require("../models/listing.model");
const ExpressError = require("../utils/ExpressErrors");

//index
const index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
};

//render newform
const renderNewForm = (req, res) => {
    if (!req.isAuthenticated()) {
        req.flash("error", "You are not logged in!");
        return res.redirect("/login");
    }
    res.render("listings/new");
};

// show
const showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({ path: "reviews", populate: { path: "author" } })
        .populate("owner");

    if (!listing) {
        // throw new ExpressError(404, "Listing not found");
        req.flash("error", "listing you requested for does not exists");
        return res.redirect("/listings");
    }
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
    ////authorization
    if (!listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You are not authorized to update this listing");
        return res.redirect(`/listings/${id}`);
    }

    res.render("listings/edit", { listing });
};

// create listing
const createListing = async (req, res) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Bad Request!");
    }

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    
    // Use ImageKit URL if available, otherwise use provided URL
    if (req.imageUrl) {
        newListing.image = req.imageUrl;
    }
    
    await newListing.save();
    req.flash("success", "New listing Created!");
    res.redirect("/listings");
};

//upadate listing
const updateListing = async (req, res) => {
    const { id } = req.params;

    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    ////authorization
    if (!listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You are not authorized to update this listing");
        return res.redirect(`/listings/${id}`);
    }

    const updateData = { ...req.body.listing };
    
    // Use ImageKit URL if available
    if (req.imageUrl) {
        updateData.image = req.imageUrl;
    }

    await Listing.findByIdAndUpdate(id, updateData, { new: true });

    req.flash("success", "Listing updated successfully");
    res.redirect(`/listings/${id}`);
};

//delete listing
const deleteListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    //authorization
    if (!listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You are not authorized to delete this listing");
        return res.redirect(`/listings/${id}`);
    }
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
