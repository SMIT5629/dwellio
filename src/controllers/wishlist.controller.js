const User = require("../models/User.model");
const Listing = require("../models/listing.model");
const { wantsJson } = require("../middlewares/auth");

// GET /wishlist
const getWishlist = async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist");
    const savedListings = (user.wishlist || []).filter(Boolean);

    res.render("users/wishlist", { savedListings });
};

// POST /wishlist/:listingId (toggle add/remove)
const toggleWishlist = async (req, res) => {
    const { listingId } = req.params;

    if (!/^[a-f\d]{24}$/i.test(listingId)) {
        if (wantsJson(req)) {
            return res.status(400).json({ success: false, message: "Invalid listing ID." });
        }
        req.flash("error", "Invalid listing ID.");
        return res.redirect("/listings");
    }

    const listing = await Listing.findById(listingId).select("_id title");
    if (!listing) {
        if (wantsJson(req)) {
            return res.status(404).json({ success: false, message: "Listing not found." });
        }
        req.flash("error", "Listing not found.");
        return res.redirect("/listings");
    }

    const user = await User.findById(req.user._id).select("wishlist");
    const alreadySaved = (user.wishlist || []).some((id) => id.equals(listing._id));

    let updatedUser;
    if (alreadySaved) {
        updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $pull: { wishlist: listing._id } },
            { new: true }
        ).select("wishlist");
    } else {
        updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $addToSet: { wishlist: listing._id } },
            { new: true }
        ).select("wishlist");
    }

    const saved = !alreadySaved;
    const message = saved
        ? `Saved "${listing.title}" to your wishlist.`
        : `Removed "${listing.title}" from your wishlist.`;

    if (wantsJson(req)) {
        return res.json({
            success: true,
            saved,
            count: updatedUser.wishlist.length,
            message,
        });
    }

    req.flash("success", message);
    const backUrl = req.get("Referer") || "/wishlist";
    return res.redirect(backUrl);
};

module.exports = {
    getWishlist,
    toggleWishlist,
};
