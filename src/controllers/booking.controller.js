const Booking = require("../models/booking.model");
const Listing = require("../models/listing.model");
const ExpressError = require("../utils/ExpressErrors");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Strict UTC midnight parser for YYYY-MM-DD strings
const parseUtcDate = (dateStr) => {
    if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return null;
    }
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }
    return date;
};

const getTodayUtc = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

// POST /listings/:id/bookings
const createBooking = async (req, res) => {
    const { id } = req.params;
    const { checkIn: checkInStr, checkOut: checkOutStr, guests } = req.body;

    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Property not found.");
        return res.redirect("/listings");
    }

    if (listing.owner && listing.owner.equals(req.user._id)) {
        req.flash("error", "You cannot book your own property.");
        return res.redirect(`/listings/${id}`);
    }

    const checkIn = parseUtcDate(checkInStr);
    const checkOut = parseUtcDate(checkOutStr);
    const todayUtc = getTodayUtc();

    if (!checkIn || !checkOut) {
        req.flash("error", "Please enter valid check-in and check-out dates.");
        return res.redirect(`/listings/${id}`);
    }

    if (checkIn < todayUtc) {
        req.flash("error", "Check-in date cannot be in the past.");
        return res.redirect(`/listings/${id}`);
    }

    if (checkOut <= checkIn) {
        req.flash("error", "Check-out date must be after the check-in date.");
        return res.redirect(`/listings/${id}`);
    }

    const maxGuests = listing.maxGuests || 4;
    const guestCount = parseInt(guests, 10);
    if (Number.isNaN(guestCount) || guestCount < 1 || guestCount > maxGuests) {
        req.flash("error", `Guests must be between 1 and ${maxGuests} for this property.`);
        return res.redirect(`/listings/${id}`);
    }

    // Overlap check: [checkInA, checkOutA) overlaps [checkInB, checkOutB) iff checkInA < checkOutB && checkOutA > checkInB
    const overlapping = await Booking.findOne({
        listing: listing._id,
        status: "confirmed",
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn },
    });

    if (overlapping) {
        const fromStr = overlapping.checkIn.toISOString().slice(0, 10);
        const toStr = overlapping.checkOut.toISOString().slice(0, 10);
        req.flash(
            "error",
            `Selected dates overlap with an existing booking (${fromStr} to ${toStr}). Please choose different dates.`
        );
        return res.redirect(`/listings/${id}`);
    }

    const nights = Math.round((checkOut - checkIn) / MS_PER_DAY);
    const pricePerNight = Number(listing.price) || 0;
    const totalPrice = nights * pricePerNight;

    const booking = new Booking({
        listing: listing._id,
        user: req.user._id,
        checkIn,
        checkOut,
        guests: guestCount,
        nights,
        pricePerNight,
        totalPrice,
        status: "confirmed",
    });

    await booking.save();

    req.flash(
        "success",
        `Booking confirmed! ${nights} night${nights > 1 ? "s" : ""} for ₹${totalPrice.toLocaleString("en-IN")}.`
    );
    res.redirect("/bookings");
};

// GET /bookings
const myBookings = async (req, res) => {
    const todayUtc = getTodayUtc();

    const myTrips = await Booking.find({ user: req.user._id })
        .populate({
            path: "listing",
            populate: { path: "owner", select: "username email" },
        })
        .sort({ createdAt: -1 });

    // Host reservations: bookings made on properties owned by current user
    const ownedListingIds = await Listing.find({ owner: req.user._id }).distinct("_id");
    const hostBookings = ownedListingIds.length
        ? await Booking.find({ listing: { $in: ownedListingIds } })
            .populate("listing", "title image location country price")
            .populate("user", "username email")
            .sort({ checkIn: -1 })
        : [];

    res.render("bookings/index", {
        myTrips,
        hostBookings,
        todayUtc,
    });
};

// PATCH /bookings/:bookingId/cancel
const cancelBooking = async (req, res) => {
    const { bookingId } = req.params;
    if (!/^[a-f\d]{24}$/i.test(bookingId)) {
        throw new ExpressError(400, "Invalid booking ID.");
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/bookings");
    }

    const isOwner = booking.user.equals(req.user._id);
    const isAdminUser = req.user.role === "admin";
    if (!isOwner && !isAdminUser) {
        req.flash("error", "You are not authorized to cancel this booking.");
        return res.redirect("/bookings");
    }

    if (booking.status === "cancelled") {
        req.flash("error", "This booking is already cancelled.");
        return res.redirect("/bookings");
    }

    if (booking.status === "completed") {
        req.flash("error", "Completed bookings cannot be cancelled.");
        return res.redirect("/bookings");
    }

    const todayUtc = getTodayUtc();
    if (!isAdminUser && booking.checkIn < todayUtc) {
        req.flash("error", "Past bookings cannot be cancelled.");
        return res.redirect("/bookings");
    }

    booking.status = "cancelled";
    await booking.save();

    req.flash("success", "Booking cancelled successfully.");
    res.redirect(req.get("Referer") && req.get("Referer").includes("/admin") ? "/admin/bookings" : "/bookings");
};

// GET /listings/:id/booked-dates
const getBookedDates = async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
        return res.status(400).json({ success: false, message: "Invalid listing ID." });
    }

    const todayUtc = getTodayUtc();
    const bookings = await Booking.find({
        listing: id,
        status: "confirmed",
        checkOut: { $gt: todayUtc },
    })
        .select("checkIn checkOut -_id")
        .sort({ checkIn: 1 })
        .lean();

    res.json({
        success: true,
        bookedDates: bookings.map((b) => ({
            checkIn: b.checkIn.toISOString().slice(0, 10),
            checkOut: b.checkOut.toISOString().slice(0, 10),
        })),
    });
};

module.exports = {
    createBooking,
    myBookings,
    cancelBooking,
    getBookedDates,
};
