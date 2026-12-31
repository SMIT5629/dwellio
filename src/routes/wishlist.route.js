const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync");
const wishlistController = require("../controllers/wishlist.controller");
const { isLoggedIn } = require("../middlewares/auth");

// Dedicated wishlist page
router.get("/", isLoggedIn, wrapAsync(wishlistController.getWishlist));

// Toggle listing in user's wishlist
router.post("/:listingId", isLoggedIn, wrapAsync(wishlistController.toggleWishlist));

module.exports = router;
