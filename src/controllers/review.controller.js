const Review = require("../models/review.model");
const Listing = require("../models/listing.model");
const ExpressError = require("../utils/ExpressErrors");

//create review
const createReview = async (req, res) => {
    if (!req.isAuthenticated()) {
        req.flash("error", "You are not logged in!");
        return res.redirect("/login");
    }
    else if (!req.body.review) {
        throw new ExpressError(400, "Bad Request!");
    }
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    const newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();
    req.flash('success', 'New Review Added!')

    res.redirect(`/listings/${listing._id}`);
};

//delete review
const deleteReview = async (req, res) => {
    const { id, reviewId } = req.params;

    const review = await Review.findById(reviewId);
    if (!review) {
        throw new ExpressError(404, "Review not found");
    }

    await Listing.findByIdAndUpdate(id, {
        $pull: { reviews: reviewId }
    });

    await Review.findByIdAndDelete(reviewId);

    req.flash('success', 'Review Deleted!')

    res.redirect(`/listings/${id}`);
};

module.exports = {
    createReview,
    deleteReview
};
