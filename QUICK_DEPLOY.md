# Quick Deployment Guide

Fast-track deployment in 15 minutes using Vercel + Render + MongoDB Atlas.

## 1. Setup MongoDB Atlas (5 minutes)

1. Visit [mongodb.com](https://www.mongodb.com/cloud/atlas/register)
2. Sign up → Create Organization → Create Project
3. Build a Cluster → Choose AWS + Mumbai region → Create free M0 cluster
4. Create Database User:
   ```
   Username: civic_admin
   Password: [Generate Strong Password - SAVE THIS]
   ```
5. Network Access → Add IP → Allow from Anywhere (0.0.0.0/0)
6. Connect → Drivers → Node.js → Copy connection string
7. Replace `<password>` with your password

**Example Connection String:**
```
mongodb+srv://civic_admin:YourPassword@cluster0.xxxxx.mongodb.net/civic_complaints?retryWrites=true&w=majority
```

## 2. Deploy Backend to Render (5 minutes)

1. Push your code to GitHub: `git push origin main`
2. Visit [render.com](https://render.com) → Sign up with GitHub
3. Click "New" → "Web Service"
4. Select your repository
5. Fill in:
   - **Name**: `my-desh-civic-backend`
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node src/server.js`
6. Add Environment Variables:
   ```
   MONGO_URI=mongodb+srv://civic_admin:password@cluster.mongodb.net/civic_complaints?retryWrites=true&w=majority
   JWT_SECRET=YourSecretKeyAt32CharsMinimumLengthHere
   CLOUDINARY_CLOUD_NAME=your-cloudinary-name
   CLOUDINARY_API_KEY=your-cloudinary-api-key
   CLOUDINARY_API_SECRET=your-cloudinary-api-secret
   TWILIO_ACCOUNT_SID=your-twilio-sid
   TWILIO_AUTH_TOKEN=your-twilio-token
   TWILIO_PHONE_NUMBER=+91XXXXXXXXXX
   NODE_ENV=production
   FRONTEND_CITIZEN_URL=http://localhost:5173
   FRONTEND_ADMIN_URL=http://localhost:5174
   ```
7. Click "Create Web Service"
8. Wait 3-5 minutes for deployment
9. **Copy your backend URL** (e.g., `https://my-desh-civic-backend.onrender.com`)

## 3. Deploy Citizen App to Vercel (3 minutes)

1. Visit [vercel.com](https://vercel.com) → Sign up with GitHub
2. Click "Add New..." → "Project"
3. Select your repository
4. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend/citizen`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add Environment Variable:
   ```
   VITE_API_BASE_URL=https://my-desh-civic-backend.onrender.com/api
   ```
6. Click "Deploy"
7. **Copy your citizen app URL** (e.g., `https://citizen-app-xxxxx.vercel.app`)

## 4. Deploy Admin App to Vercel (2 minutes)

1. In Vercel dashboard, click "Add New..." → "Project"
2. Select **same repository**
3. Configure:
   - **Root Directory**: `frontend/admin`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variable:
   ```
   VITE_API_BASE_URL=https://my-desh-civic-backend.onrender.com/api
   ```
5. Click "Deploy"
6. **Copy your admin app URL** (e.g., `https://admin-app-xxxxx.vercel.app`)

## 5. Update Backend CORS Configuration

Back in Render dashboard:
1. Go to your backend service
2. Click "Environment"
3. Update:
   ```
   FRONTEND_CITIZEN_URL=https://citizen-app-xxxxx.vercel.app
   FRONTEND_ADMIN_URL=https://admin-app-xxxxx.vercel.app
   ```
4. Service auto-redeploys with new environment

## 6. Test Your Deployment

### Test Backend
```bash
curl https://my-desh-civic-backend.onrender.com/api/health
```

### Test Citizen App
Visit: `https://citizen-app-xxxxx.vercel.app`
1. Sign up with phone number
2. Click "Report Issue"
3. Click "Tap to detect your location"
4. Fill form and submit
5. Verify you get a tracking code

### Test Admin Dashboard
Visit: `https://admin-app-xxxxx.vercel.app`
1. Login with admin phone number
2. Verify you see the complaint you just created
3. Try updating status

## 7. Important Notes

### First Cold Start
- First request takes 10-30 seconds (Render spins up service)
- Subsequent requests are fast
- Upgrade to paid plan for "always on" if needed

### CORS Issues
If you get CORS errors:
1. Check frontend URLs are correct in backend environment
2. Verify backend redeployed after env change
3. Clear browser cache (Ctrl+Shift+Delete)

### Database Connection Issues
If "Cannot connect to database":
1. Check IP whitelist in MongoDB Atlas
2. Verify connection string has correct password
3. Check MONGO_URI environment variable on Render

## Quick Reference

| Component | Provider | URL |
|-----------|----------|-----|
| Backend API | Render | `https://my-desh-civic-backend.onrender.com` |
| Citizen App | Vercel | `https://citizen-app-xxxxx.vercel.app` |
| Admin Dashboard | Vercel | `https://admin-app-xxxxx.vercel.app` |
| Database | MongoDB Atlas | `https://cloud.mongodb.com` |
| Logs | Render Dashboard | `https://dashboard.render.com` |

## Troubleshooting

**Q: App shows "Cannot reach API"**
A: Check VITE_API_BASE_URL in Vercel environment variables matches your backend URL

**Q: "Unauthorized" when trying to login**
A: Check JWT_SECRET is set on Render and matches what frontend expects

**Q: Images not uploading**
A: Verify Cloudinary credentials are correct on Render

**Q: SMS not sending**
A: Verify Twilio phone number is in international format (+91 for India, +1 for US)

---

For detailed troubleshooting, see [DEPLOYMENT.md](./DEPLOYMENT.md)
