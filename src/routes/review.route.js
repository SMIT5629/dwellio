const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const reviewsController = require("../controllers/review.controller");
const { validateReview } = require("../middlewares/validators");
const { isLoggedIn } = require("../middlewares/auth");


//create review
router.post(
    "/",
    isLoggedIn,
    validateReview(false),
    wrapAsync(reviewsController.createReview),
);

//delete review
router.delete(
    "/:reviewId",
    isLoggedIn,
    wrapAsync(reviewsController.deleteReview),
);

module.exports = router;
