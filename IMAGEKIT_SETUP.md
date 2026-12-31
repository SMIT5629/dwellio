# ImageKit Integration Setup - Summary of Changes

## Overview
Successfully integrated ImageKit multer middleware for handling image uploads in the Dwellio application. Replaced URL-based image uploads with actual file uploads.

## Environment Variables Required
Make sure these are added to your `.env` file:
```
IMAGEKIT_PUBLIC_KEY=your_public_key
IMAGEKIT_PRIVATE_KEY=your_private_key
IMAGEKIT_URL_ENDPOINT=your_url_endpoint
```

## Files Created

### 1. **src/middlewares/imagekit.js** (NEW)
- Created ImageKit multer middleware for handling file uploads
- Features:
  - Memory storage (no disk storage needed)
  - File type validation (images only)
  - 10MB file size limit
  - Automatic folder organization (/listings, /avatars)
  - Error handling with flash messages

## Files Modified

### 2. **src/models/User.model.js**
- Added `avatar` field (String, optional)
- Stores ImageKit URL for user avatars

### 3. **src/models/listing.model.js**
- Simplified `image` field schema
- Removed complex setter logic
- Now stores ImageKit URLs directly

### 4. **src/controllers/listing.controller.js**
- Updated `createListing()`: Handles ImageKit URL from req.imageUrl
- Updated `updateListing()`: Supports optional image updates via ImageKit

### 5. **src/controllers/user.controller.js**
- Updated `signUp()`: Captures avatar upload during registration
- Added `updateAvatar()`: New endpoint for updating user avatar after login
- Exports new updateAvatar function

### 6. **src/routes/listing.route.js**
- Imported imagekit middleware
- Updated POST route: Added `upload.single("listing[image]")` and `uploadToImageKit` middleware
- Updated PUT route: Added same middleware for updating listings with new images

### 7. **src/routes/user.route.js**
- Imported imagekit middleware
- Updated signup form: Added `enctype="multipart/form-data"`
- Added POST `/avatar` route for avatar uploads by logged-in users

### 8. **src/views/listings/new.ejs**
- Changed form from `enctype="multipart/form-data"`
- Changed image input from `type="url"` to `type="file"`
- Added file upload helper text (10MB, JPG/PNG/GIF)

### 9. **src/views/listings/edit.ejs**
- Added `enctype="multipart/form-data"` to form
- Shows current image preview
- Changed image input to file upload with optional update option
- Keeps current image if no new file selected

### 10. **src/views/users/signup.ejs**
- Added `enctype="multipart/form-data"` to form
- Added optional avatar upload field
- Shows helper text for supported formats

### 11. **public/css/styles.css**
- **FIXED BUG**: Simplified `.listing-contactdetail` styling
  - Removed conflicting color override
  - Changed margin from `0%` to `1rem`
  - Now consistent color (#222) for all text

## How It Works

### For Listings
1. User selects image file in new/edit listing form
2. Form submits with `enctype="multipart/form-data"`
3. Multer captures file in memory
4. ImageKit middleware uploads to ImageKit and returns URL
5. Controller stores ImageKit URL in database

### For User Avatars
1. During signup: User optionally uploads avatar
2. Avatar handled by multer and uploaded to ImageKit
3. URL stored in user document
4. After login: User can update avatar via POST `/avatar` endpoint

## Upload Limits
- **File Size**: Max 10MB
- **Allowed Types**: JPEG, PNG, GIF
- **Folders**: /listings (for listing images), /avatars (for user avatars)

## Testing the Integration
1. Start dev server: `npm run dev`
2. Try creating new listing with image upload
3. Try editing listing to change image
4. Try signing up with avatar
5. Verify images appear correctly on pages

## Notes
- Images are no longer stored as URLs from user input
- All images go through ImageKit for consistency and optimization
- ImageKit handles CDN delivery automatically
- Removed manual URL validation from forms
