const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync");
const bookingController = require("../controllers/booking.controller");
const { isLoggedIn } = require("../middlewares/auth");
const { validateBooking } = require("../middlewares/validators");

// View current user's bookings and host reservations
router.get("/bookings", isLoggedIn, wrapAsync(bookingController.myBookings));

// Cancel a booking
router.patch("/bookings/:bookingId/cancel", isLoggedIn, wrapAsync(bookingController.cancelBooking));

// Create a booking for a listing
router.post(
    "/listings/:id/bookings",
    isLoggedIn,
    validateBooking,
    wrapAsync(bookingController.createBooking)
);

// Public JSON endpoint of upcoming booked date ranges for a listing
router.get("/listings/:id/booked-dates", wrapAsync(bookingController.getBookedDates));

module.exports = router;
