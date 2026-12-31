const Listing = require("../models/listing.model");
const Booking = require("../models/booking.model");
const ExpressError = require("../utils/ExpressErrors");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const canManageListing = (listing, user) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return Boolean(listing.owner && listing.owner.equals(user._id));
};

// Index with Search & Filters
const index = async (req, res) => {
    const {
        q = "",
        minPrice = "",
        maxPrice = "",
        category = "",
        guests = "",
        sort = "newest",
    } = req.query;

    const filterConditions = [];

    const trimmedQuery = typeof q === "string" ? q.trim() : "";
    if (trimmedQuery) {
        const regex = new RegExp(escapeRegex(trimmedQuery), "i");
        filterConditions.push({
            $or: [
                { location: regex },
                { country: regex },
                { title: regex },
            ],
        });
    }

    const minP = minPrice !== "" ? Number(minPrice) : NaN;
    const maxP = maxPrice !== "" ? Number(maxPrice) : NaN;
    if ((!Number.isNaN(minP) && minP >= 0) || (!Number.isNaN(maxP) && maxP >= 0)) {
        const priceQuery = {};
        if (!Number.isNaN(minP) && minP >= 0) priceQuery.$gte = minP;
        if (!Number.isNaN(maxP) && maxP >= 0) priceQuery.$lte = maxP;
        filterConditions.push({ price: priceQuery });
    }

    const validCategory =
        typeof category === "string" && Listing.CATEGORIES.includes(category)
            ? category
            : "";
    if (validCategory) {
        if (validCategory === "Other") {
            filterConditions.push({
                $or: [{ category: "Other" }, { category: { $exists: false } }],
            });
        } else {
            filterConditions.push({ category: validCategory });
        }
    }

    const guestsNum = guests !== "" ? parseInt(guests, 10) : NaN;
    if (!Number.isNaN(guestsNum) && guestsNum >= 1) {
        if (guestsNum <= 4) {
            filterConditions.push({
                $or: [
                    { maxGuests: { $gte: guestsNum } },
                    { maxGuests: { $exists: false } },
                ],
            });
        } else {
            filterConditions.push({ maxGuests: { $gte: guestsNum } });
        }
    }

    const mongoFilter = filterConditions.length > 0 ? { $and: filterConditions } : {};

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { price: 1 };
    else if (sort === "price_desc") sortOption = { price: -1 };

    const allListings = await Listing.find(mongoFilter).sort(sortOption);

    const hasActiveFilters = Boolean(
        trimmedQuery ||
        (!Number.isNaN(minP) && minP >= 0) ||
        (!Number.isNaN(maxP) && maxP >= 0) ||
        validCategory ||
        (!Number.isNaN(guestsNum) && guestsNum >= 1) ||
        (sort && sort !== "newest")
    );

    res.render("listings/index", {
        allListings,
        categories: Listing.CATEGORIES,
        filters: {
            q: trimmedQuery,
            minPrice: !Number.isNaN(minP) && minP >= 0 ? String(minP) : "",
            maxPrice: !Number.isNaN(maxP) && maxP >= 0 ? String(maxP) : "",
            category: validCategory,
            guests: !Number.isNaN(guestsNum) && guestsNum >= 1 ? String(guestsNum) : "",
            sort: ["newest", "price_asc", "price_desc"].includes(sort) ? sort : "newest",
        },
        hasActiveFilters,
    });
};

// Render new form
const renderNewForm = (req, res) => {
    if (!req.isAuthenticated()) {
        req.flash("error", "You are not logged in!");
        return res.redirect("/login");
    }
    res.render("listings/new", { categories: Listing.CATEGORIES });
};

// Show listing
const showListing = async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid listing ID.");
        return res.redirect("/listings");
    }

    const listing = await Listing.findById(id)
        .populate({ path: "reviews", populate: { path: "author" } })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested does not exist.");
        return res.redirect("/listings");
    }

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const upcomingBookings = await Booking.find({
        listing: listing._id,
        status: "confirmed",
        checkOut: { $gt: todayUtc },
    })
        .select("checkIn checkOut -_id")
        .sort({ checkIn: 1 })
        .lean();

    const bookedDates = upcomingBookings.map((b) => ({
        checkIn: b.checkIn.toISOString().slice(0, 10),
        checkOut: b.checkOut.toISOString().slice(0, 10),
    }));

    const todayStr = todayUtc.toISOString().slice(0, 10);

    res.render("listings/show", {
        listing,
        bookedDates,
        todayStr,
    });
};

// Edit form
const renderEditForm = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
        req.flash("error", "Listing you requested does not exist.");
        return res.redirect("/listings");
    }

    if (!canManageListing(listing, res.locals.currUser)) {
        req.flash("error", "You are not authorized to update this listing.");
        return res.redirect(`/listings/${id}`);
    }

    res.render("listings/edit", { listing, categories: Listing.CATEGORIES });
};

// Create listing
const createListing = async (req, res) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Bad Request!");
    }

    const newListing = new Listing({
        ...req.body.listing,
        category: req.body.listing.category || "Other",
        maxGuests: req.body.listing.maxGuests ? Number(req.body.listing.maxGuests) : 4,
    });
    newListing.owner = req.user._id;

    if (req.imageUrl) {
        newListing.image = req.imageUrl;
    }

    await newListing.save();
    req.flash("success", "New listing created!");
    res.redirect("/listings");
};

// Update listing
const updateListing = async (req, res) => {
    const { id } = req.params;

    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (!canManageListing(listing, res.locals.currUser)) {
        req.flash("error", "You are not authorized to update this listing.");
        return res.redirect(`/listings/${id}`);
    }

    const updateData = {
        ...req.body.listing,
        category: req.body.listing.category || listing.category || "Other",
        maxGuests: req.body.listing.maxGuests ? Number(req.body.listing.maxGuests) : (listing.maxGuests || 4),
    };

    if (req.imageUrl) {
        updateData.image = req.imageUrl;
    }

    await Listing.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

    req.flash("success", "Listing updated successfully.");
    res.redirect(`/listings/${id}`);
};

// Delete listing
const deleteListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (!canManageListing(listing, res.locals.currUser)) {
        req.flash("error", "You are not authorized to delete this listing.");
        return res.redirect(`/listings/${id}`);
    }

    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing deleted!");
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
