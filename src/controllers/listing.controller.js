const Listing = require("../models/listing.model");
const Booking = require("../models/booking.model");
const ExpressError = require("../utils/ExpressErrors");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const canManageListing = (listing, user) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return Boolean(listing.owner && listing.owner.equals(user._id));
};

const CATEGORY_LEGACY_KEYWORDS = {
    Beachfront: /beachfront|beachside|beach|ocean|sea\b|coast/i,
    Cabin: /cabin|cottage|lodge|chalet/i,
    City: /city|urban|downtown|apartment|loft|penthouse/i,
    Luxury: /luxury|royal|palace|resort|penthouse/i,
    Mountain: /mountain|hill|hilltop|alpine|alps|slope/i,
    Villa: /villa|palace|haveli|bungalow|estate/i,
    Treehouse: /treehouse|treetop|forest/i,
    Trending: /trending|heritage|royal|unique|houseboat|camp/i,
    Lakefront: /lake|lakefront|riverside|river|houseboat|waterfront/i,
};

// Index with Search & Filters aligned with Listing model fields
const index = async (req, res) => {
    const {
        q = "",
        location = "",
        country = "",
        minPrice = "",
        maxPrice = "",
        category = "",
        guests = "",
        sort = "newest",
    } = req.query;

    const filterConditions = [];

    // Multi-word keyword search across Listing text fields
    const trimmedQuery = typeof q === "string" ? q.trim() : "";
    if (trimmedQuery) {
        const tokens = trimmedQuery.split(/\s+/).filter(Boolean).slice(0, 6);
        for (const token of tokens) {
            const regex = new RegExp(escapeRegex(token), "i");
            filterConditions.push({
                $or: [
                    { title: regex },
                    { description: regex },
                    { location: regex },
                    { country: regex },
                    { category: regex },
                    { holdername: regex },
                ],
            });
        }
    }

    // Dedicated location filter (Listing.location)
    const trimmedLocation = typeof location === "string" ? location.trim() : "";
    if (trimmedLocation) {
        filterConditions.push({ location: new RegExp(escapeRegex(trimmedLocation), "i") });
    }

    // Dedicated country filter (Listing.country)
    const trimmedCountry = typeof country === "string" ? country.trim() : "";
    if (trimmedCountry) {
        filterConditions.push({
            country: new RegExp(`^${escapeRegex(trimmedCountry)}$`, "i"),
        });
    }

    // Price range filter (Listing.price)
    let minP = minPrice !== "" ? Number(minPrice) : NaN;
    let maxP = maxPrice !== "" ? Number(maxPrice) : NaN;
    if (!Number.isNaN(minP) && minP < 0) minP = NaN;
    if (!Number.isNaN(maxP) && maxP < 0) maxP = NaN;
    if (!Number.isNaN(minP) && !Number.isNaN(maxP) && minP > maxP) {
        const temp = minP;
        minP = maxP;
        maxP = temp;
    }
    if (!Number.isNaN(minP) || !Number.isNaN(maxP)) {
        const priceQuery = {};
        if (!Number.isNaN(minP)) priceQuery.$gte = minP;
        if (!Number.isNaN(maxP)) priceQuery.$lte = maxP;
        filterConditions.push({ price: priceQuery });
    }

    // Category filter (Listing.category, with keyword fallback for legacy docs lacking category)
    const validCategory =
        typeof category === "string" && Listing.CATEGORIES.includes(category)
            ? category
            : "";
    if (validCategory) {
        if (validCategory === "Other") {
            filterConditions.push({
                $or: [
                    { category: "Other" },
                    { category: { $exists: false } },
                    { category: null },
                ],
            });
        } else {
            const legacyRegex = CATEGORY_LEGACY_KEYWORDS[validCategory];
            if (legacyRegex) {
                filterConditions.push({
                    $or: [
                        { category: validCategory },
                        {
                            category: { $in: [null, undefined] },
                            $or: [
                                { title: legacyRegex },
                                { description: legacyRegex },
                                { location: legacyRegex },
                            ],
                        },
                    ],
                });
            } else {
                filterConditions.push({ category: validCategory });
            }
        }
    }

    // Guests capacity filter (Listing.maxGuests, schema default 4 for legacy docs)
    const rawGuests = guests !== "" ? parseInt(guests, 10) : NaN;
    const guestsNum = !Number.isNaN(rawGuests) && rawGuests >= 1 ? Math.min(rawGuests, 20) : NaN;
    if (!Number.isNaN(guestsNum)) {
        if (guestsNum <= 4) {
            filterConditions.push({
                $or: [
                    { maxGuests: { $gte: guestsNum } },
                    { maxGuests: { $exists: false } },
                    { maxGuests: null },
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

    const [allListings, rawCountries] = await Promise.all([
        Listing.find(mongoFilter).sort(sortOption),
        Listing.distinct("country"),
    ]);

    const availableCountries = rawCountries
        .filter((c) => typeof c === "string" && c.trim().length > 0)
        .map((c) => c.trim())
        .sort((a, b) => a.localeCompare(b));

    const hasActiveFilters = Boolean(
        trimmedQuery ||
        trimmedLocation ||
        trimmedCountry ||
        !Number.isNaN(minP) ||
        !Number.isNaN(maxP) ||
        validCategory ||
        !Number.isNaN(guestsNum) ||
        (sort && sort !== "newest")
    );

    res.render("listings/index", {
        allListings,
        categories: Listing.CATEGORIES,
        availableCountries,
        filters: {
            q: trimmedQuery,
            location: trimmedLocation,
            country: trimmedCountry,
            minPrice: !Number.isNaN(minP) ? String(minP) : "",
            maxPrice: !Number.isNaN(maxP) ? String(maxP) : "",
            category: validCategory,
            guests: !Number.isNaN(guestsNum) ? String(guestsNum) : "",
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
