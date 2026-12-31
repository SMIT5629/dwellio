const User = require("../models/User.model");
const Listing = require("../models/listing.model");
const Booking = require("../models/booking.model");
const Review = require("../models/review.model");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /admin
const dashboard = async (req, res) => {
    const [
        totalUsers,
        totalAdmins,
        totalListings,
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        completedBookings,
        revenueAgg,
        categoryAgg,
        recentBookings,
        recentUsers,
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "admin" }),
        Listing.countDocuments(),
        Booking.countDocuments(),
        Booking.countDocuments({ status: "confirmed" }),
        Booking.countDocuments({ status: "cancelled" }),
        Booking.countDocuments({ status: "completed" }),
        Booking.aggregate([
            { $match: { status: { $in: ["confirmed", "completed"] } } },
            { $group: { _id: null, total: { $sum: "$totalPrice" } } },
        ]),
        Listing.aggregate([
            { $group: { _id: { $ifNull: ["$category", "Other"] }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]),
        Booking.find()
            .populate("user", "username email")
            .populate("listing", "title location")
            .sort({ createdAt: -1 })
            .limit(6),
        User.find()
            .select("username email role avatar createdAt")
            .sort({ createdAt: -1 })
            .limit(5),
    ]);

    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

    res.render("admin/dashboard", {
        activeTab: "overview",
        stats: {
            totalUsers,
            totalAdmins,
            totalListings,
            totalBookings,
            confirmedBookings,
            cancelledBookings,
            completedBookings,
            totalRevenue,
        },
        categoryAgg,
        recentBookings,
        recentUsers,
    });
};

// GET /admin/users
const manageUsers = async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filter = q
        ? {
            $or: [
                { username: new RegExp(escapeRegex(q), "i") },
                { email: new RegExp(escapeRegex(q), "i") },
            ],
        }
        : {};

    const [users, listingCounts, bookingCounts] = await Promise.all([
        User.find(filter).sort({ createdAt: -1 }),
        Listing.aggregate([{ $group: { _id: "$owner", count: { $sum: 1 } } }]),
        Booking.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
    ]);

    const listingCountMap = new Map(
        listingCounts.filter((x) => x._id).map((x) => [String(x._id), x.count])
    );
    const bookingCountMap = new Map(
        bookingCounts.filter((x) => x._id).map((x) => [String(x._id), x.count])
    );

    const enrichedUsers = users.map((u) => ({
        ...u.toObject(),
        listingCount: listingCountMap.get(String(u._id)) || 0,
        bookingCount: bookingCountMap.get(String(u._id)) || 0,
    }));

    res.render("admin/users", {
        activeTab: "users",
        users: enrichedUsers,
        searchQuery: q,
    });
};

// PATCH /admin/users/:id/role
const updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid user ID.");
        return res.redirect("/admin/users");
    }

    if (!["user", "admin"].includes(role)) {
        req.flash("error", "Invalid role specified.");
        return res.redirect("/admin/users");
    }

    if (req.user._id.equals(id) && role !== "admin") {
        req.flash("error", "You cannot remove admin privileges from your own account.");
        return res.redirect("/admin/users");
    }

    const user = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!user) {
        req.flash("error", "User not found.");
        return res.redirect("/admin/users");
    }

    req.flash("success", `Updated ${user.username}'s role to ${role}.`);
    res.redirect("/admin/users");
};

// DELETE /admin/users/:id
const deleteUser = async (req, res) => {
    const { id } = req.params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid user ID.");
        return res.redirect("/admin/users");
    }

    if (req.user._id.equals(id)) {
        req.flash("error", "You cannot delete your own admin account.");
        return res.redirect("/admin/users");
    }

    const user = await User.findById(id);
    if (!user) {
        req.flash("error", "User not found.");
        return res.redirect("/admin/users");
    }

    // Delete user's listings via findOneAndDelete so cascade hooks fire
    const userListings = await Listing.find({ owner: user._id }).select("_id");
    for (const l of userListings) {
        await Listing.findByIdAndDelete(l._id);
    }

    await Booking.deleteMany({ user: user._id });
    const userReviews = await Review.find({ author: user._id }).select("_id");
    if (userReviews.length > 0) {
        const reviewIds = userReviews.map((r) => r._id);
        await Listing.updateMany({}, { $pull: { reviews: { $in: reviewIds } } });
        await Review.deleteMany({ _id: { $in: reviewIds } });
    }

    await User.findByIdAndDelete(user._id);

    req.flash("success", `Deleted user "${user.username}" and associated records.`);
    res.redirect("/admin/users");
};

// GET /admin/listings
const manageListings = async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const category =
        typeof req.query.category === "string" && Listing.CATEGORIES.includes(req.query.category)
            ? req.query.category
            : "";

    const conditions = [];
    if (q) {
        const regex = new RegExp(escapeRegex(q), "i");
        conditions.push({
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
    if (category) {
        conditions.push(
            category === "Other"
                ? { $or: [{ category: "Other" }, { category: { $exists: false } }] }
                : { category }
        );
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    const [listings, bookingCounts] = await Promise.all([
        Listing.find(filter)
            .populate("owner", "username email")
            .sort({ createdAt: -1 }),
        Booking.aggregate([{ $group: { _id: "$listing", count: { $sum: 1 } } }]),
    ]);

    const bookingCountMap = new Map(
        bookingCounts.filter((x) => x._id).map((x) => [String(x._id), x.count])
    );

    const enrichedListings = listings.map((l) => ({
        ...l.toObject(),
        bookingCount: bookingCountMap.get(String(l._id)) || 0,
    }));

    res.render("admin/listings", {
        activeTab: "listings",
        listings: enrichedListings,
        categories: Listing.CATEGORIES,
        searchQuery: q,
        selectedCategory: category,
    });
};

// DELETE /admin/listings/:id
const deleteListing = async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid listing ID.");
        return res.redirect("/admin/listings");
    }

    const deleted = await Listing.findByIdAndDelete(id);
    if (!deleted) {
        req.flash("error", "Listing not found.");
        return res.redirect("/admin/listings");
    }

    req.flash("success", `Deleted listing "${deleted.title}".`);
    res.redirect("/admin/listings");
};

// GET /admin/bookings
const manageBookings = async (req, res) => {
    const status = ["confirmed", "cancelled", "completed"].includes(req.query.status)
        ? req.query.status
        : "";
    const filter = status ? { status } : {};

    const bookings = await Booking.find(filter)
        .populate("user", "username email")
        .populate("listing", "title location country price image")
        .sort({ createdAt: -1 });

    res.render("admin/bookings", {
        activeTab: "bookings",
        bookings,
        selectedStatus: status,
    });
};

// PATCH /admin/bookings/:id/status
const updateBookingStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid booking ID.");
        return res.redirect("/admin/bookings");
    }

    if (!["confirmed", "cancelled", "completed"].includes(status)) {
        req.flash("error", "Invalid booking status.");
        return res.redirect("/admin/bookings");
    }

    const booking = await Booking.findById(id);
    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/admin/bookings");
    }

    // Prevent overlapping confirmed bookings if re-confirming
    if (status === "confirmed" && booking.status !== "confirmed") {
        const overlapping = await Booking.findOne({
            _id: { $ne: booking._id },
            listing: booking.listing,
            status: "confirmed",
            checkIn: { $lt: booking.checkOut },
            checkOut: { $gt: booking.checkIn },
        });
        if (overlapping) {
            req.flash("error", "Cannot confirm: dates overlap with another confirmed booking.");
            return res.redirect("/admin/bookings");
        }
    }

    booking.status = status;
    await booking.save();

    req.flash("success", `Booking status updated to ${status}.`);
    res.redirect("/admin/bookings");
};

// DELETE /admin/bookings/:id
const deleteBooking = async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
        req.flash("error", "Invalid booking ID.");
        return res.redirect("/admin/bookings");
    }

    const deleted = await Booking.findByIdAndDelete(id);
    if (!deleted) {
        req.flash("error", "Booking not found.");
        return res.redirect("/admin/bookings");
    }

    req.flash("success", "Booking deleted successfully.");
    res.redirect("/admin/bookings");
};

module.exports = {
    dashboard,
    manageUsers,
    updateUserRole,
    deleteUser,
    manageListings,
    deleteListing,
    manageBookings,
    updateBookingStatus,
    deleteBooking,
};
