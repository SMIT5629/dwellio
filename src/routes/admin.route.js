const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync");
const adminController = require("../controllers/admin.controller");
const { isLoggedIn, isAdmin } = require("../middlewares/auth");

// Protect every admin route with authentication + role check
router.use(isLoggedIn, isAdmin);

// Overview & statistics
router.get("/", wrapAsync(adminController.dashboard));

// User management
router.get("/users", wrapAsync(adminController.manageUsers));
router.patch("/users/:id/role", wrapAsync(adminController.updateUserRole));
router.delete("/users/:id", wrapAsync(adminController.deleteUser));

// Listing management
router.get("/listings", wrapAsync(adminController.manageListings));
router.delete("/listings/:id", wrapAsync(adminController.deleteListing));

// Booking management
router.get("/bookings", wrapAsync(adminController.manageBookings));
router.patch("/bookings/:id/status", wrapAsync(adminController.updateBookingStatus));
router.delete("/bookings/:id", wrapAsync(adminController.deleteBooking));

module.exports = router;
