# Production Deployment Checklist

Use this checklist to ensure everything is ready before deploying to production.

## Pre-Deployment Setup

### GitHub Repository
- [ ] All code committed and pushed to main branch
- [ ] No sensitive data (API keys, passwords) in repository
- [ ] `.env` files added to `.gitignore`
- [ ] README.md updated with project info

### Environment Variables
- [ ] Backend `.env` created with production values
- [ ] Frontend citizen `.env` created with production API URL
- [ ] Frontend admin `.env` created with production API URL

## Database Setup

### MongoDB Atlas
- [ ] Account created at mongodb.com
- [ ] Database cluster created (M0 free tier or higher)
- [ ] Database user created (with strong password)
- [ ] IP whitelist configured (0.0.0.0/0 for flexibility, or specific IPs)
- [ ] Connection string copied and verified
- [ ] Departments seeded in production database

## Backend Deployment (Render)

### Render Account & Project
- [ ] Render.com account created
- [ ] GitHub repository connected
- [ ] Web Service created from repository
- [ ] Root directory set to `backend/`
- [ ] Build command: `npm install`
- [ ] Start command: `node src/server.js`

### Environment Variables on Render
- [ ] `MONGO_URI` - Production MongoDB connection string
- [ ] `JWT_SECRET` - Strong secret (min 32 chars)
- [ ] `CLOUDINARY_CLOUD_NAME`
- [ ] `CLOUDINARY_API_KEY`
- [ ] `CLOUDINARY_API_SECRET`
- [ ] `TWILIO_ACCOUNT_SID`
- [ ] `TWILIO_AUTH_TOKEN`
- [ ] `TWILIO_PHONE_NUMBER`
- [ ] `FRONTEND_CITIZEN_URL` - Will be updated after Vercel deployment
- [ ] `FRONTEND_ADMIN_URL` - Will be updated after Vercel deployment
- [ ] `NODE_ENV` = `production`

### Backend Deployment Status
- [ ] Build successful
- [ ] No runtime errors in logs
- [ ] Health check endpoint works: `GET /api/health`
- [ ] Backend URL noted: `https://my-desh-civic-backend.onrender.com`

## Frontend Deployment (Vercel)

### Citizen App
- [ ] Vercel account created
- [ ] GitHub repository connected
- [ ] New project created
- [ ] Root directory: `frontend/citizen`
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Environment variable: `VITE_API_BASE_URL` = backend API URL
- [ ] Deployment successful
- [ ] App URL noted: `https://citizen-xxxxx.vercel.app`
- [ ] Test: Page loads without errors
- [ ] Test: Can see API requests in network tab

### Admin App
- [ ] New project created
- [ ] Root directory: `frontend/admin`
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Environment variable: `VITE_API_BASE_URL` = backend API URL
- [ ] Deployment successful
- [ ] App URL noted: `https://admin-xxxxx.vercel.app`
- [ ] Test: Page loads without errors

## Post-Deployment Configuration

### Update Backend CORS
- [ ] Backend environment updated with Vercel app URLs:
  - [ ] `FRONTEND_CITIZEN_URL` = `https://citizen-xxxxx.vercel.app`
  - [ ] `FRONTEND_ADMIN_URL` = `https://admin-xxxxx.vercel.app`
- [ ] Backend redeployed (auto-triggered on env change)

### Verify CORS
- [ ] Open citizen app in browser
- [ ] Open browser DevTools → Network tab
- [ ] Make an API request
- [ ] Check response headers: `Access-Control-Allow-Origin` is set correctly

## Functional Testing

### Citizen App Testing
- [ ] [ ] Login with test account works
- [ ] [ ] "Report Issue" page loads
- [ ] [ ] Location detection works (or manual entry)
- [ ] [ ] Can select category and upload image
- [ ] [ ] Submit report creates complaint
- [ ] [ ] Tracking ID displayed
- [ ] [ ] SMS notification received (if SMS configured)
- [ ] [ ] "My Reports" page shows submitted complaints
- [ ] [ ] "Nearby Feed" shows issues near location

### Admin Dashboard Testing
- [ ] [ ] Login with admin account works
- [ ] [ ] Dashboard loads complaint list
- [ ] [ ] Can view complaint details
- [ ] [ ] Can update complaint status
- [ ] [ ] Can add status update/notes
- [ ] [ ] Filters work (category, status, date range)
- [ ] [ ] Pagination works
- [ ] [ ] Images load correctly

### Data Integrity Testing
- [ ] [ ] MongoDB Atlas shows new complaints
- [ ] [ ] User records created correctly
- [ ] [ ] Images stored in Cloudinary
- [ ] [ ] Cloudinary URLs are accessible

## Performance & Security Testing

### Performance
- [ ] [ ] Homepage loads in < 3 seconds
- [ ] [ ] API responses < 500ms on average
- [ ] [ ] No console errors in DevTools
- [ ] [ ] Images optimized (not mega-sized files)

### Security
- [ ] [ ] HTTPS working on all apps (green lock icon)
- [ ] [ ] No sensitive data in network requests
- [ ] [ ] JWT tokens properly sent/stored
- [ ] [ ] CORS properly configured (no overly permissive origins)
- [ ] [ ] Rate limiting working (test by making many requests)

## Monitoring Setup

### Render Backend Monitoring
- [ ] [ ] Check logs for errors regularly
- [ ] [ ] Monitor response times
- [ ] [ ] Set up alerts (if available in plan)

### Vercel Frontend Monitoring
- [ ] [ ] Check deployment logs
- [ ] [ ] Monitor build times
- [ ] [ ] Check error rates in Analytics

### Database Monitoring
- [ ] [ ] Monitor MongoDB storage usage
- [ ] [ ] Check connection metrics
- [ ] [ ] Set up alerts for quota limits

## Post-Deployment Maintenance

### Backup & Recovery
- [ ] [ ] Enable MongoDB Atlas automated backups
- [ ] [ ] Document recovery procedures
- [ ] [ ] Test restore process (optional but recommended)

### Documentation
- [ ] [ ] Document all deployed URLs
- [ ] [ ] Document admin credentials location
- [ ] [ ] Create runbook for common issues
- [ ] [ ] Document how to scale if needed

### Users
- [ ] [ ] Notify test users of production launch
- [ ] [ ] Provide user documentation/help
- [ ] [ ] Monitor user feedback

## Rollback Plan

In case of critical issues:
- [ ] [ ] Know how to revert to previous deployment on Render
- [ ] [ ] Know how to rollback frontend on Vercel
- [ ] [ ] Have database backup ready
- [ ] [ ] Document rollback steps

---

## Common Issues & Solutions

### "Connection refused" from frontend to backend
**Solution**: Check CORS configuration and API URL in frontend .env

### "Database connection failed"
**Solution**: Verify IP whitelist in MongoDB Atlas, check connection string

### "Module not found" in build
**Solution**: Run `npm install` locally, commit package-lock.json, redeploy

### "CORS error when calling API"
**Solution**: Update FRONTEND_CITIZEN_URL and FRONTEND_ADMIN_URL in backend, redeploy

### "File upload fails"
**Solution**: Verify Cloudinary credentials, check upload preset, verify file size limits

### "SMS not sending"
**Solution**: Verify Twilio credentials, check phone number format, ensure account has credits

---

## Deployment Complete! 🎉

Once all items are checked, your application is ready for production use.

**Key URLs to save:**
- Production Backend API: `https://my-desh-civic-backend.onrender.com`
- Citizen App: `https://citizen-app-xxxxx.vercel.app`
- Admin Dashboard: `https://admin-app-xxxxx.vercel.app`
- MongoDB Atlas: `https://cloud.mongodb.com`
- Render Dashboard: `https://dashboard.render.com`
- Vercel Dashboard: `https://vercel.com/dashboard`
