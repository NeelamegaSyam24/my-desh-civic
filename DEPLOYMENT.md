# Deployment Guide - My Desh Civic

Complete guide to deploy the civic complaints application to production.

---

## 1. MongoDB Atlas Setup

### Create MongoDB Atlas Account & Database

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Sign up and create a new organization
3. Create a new project: `my-desh-civic`
4. Build a cluster:
   - **Cloud Provider**: AWS
   - **Region**: Choose closest to your users (e.g., Asia - Mumbai for India)
   - **Cluster Tier**: M0 (Free - 512 MB storage, good for testing)
5. Create a database user:
   - Username: `civic_admin`
   - Password: Generate a strong password (save it securely)
   - Add additional user roles: `readWriteAnyDatabase`
6. Add IP Whitelist:
   - Click "Network Access"
   - Click "Add IP Address"
   - Select "Allow access from anywhere" (0.0.0.0/0) for production flexibility
   - Or whitelist specific IPs: Render, Railway servers
7. Get Connection String:
   - Click "Connect"
   - Select "Drivers" → "Node.js"
   - Copy the connection string
   - Replace `<password>` with your database password
   - Keep this string secure!

**Connection String Format:**
```
mongodb+srv://civic_admin:<password>@cluster0.xxxxx.mongodb.net/civic_complaints?retryWrites=true&w=majority
```

---

## 2. Backend Deployment (Render or Railway)

### Option A: Deploy to Render (Recommended - Free Tier)

#### Step 1: Prepare Backend

1. Ensure your backend has a `Procfile` (create if not exists):
   ```
   web: node src/server.js
   ```

2. Update your backend `.env.example` with production variables:
   ```
   PORT=10000
   NODE_ENV=production
   MONGO_URI=mongodb+srv://civic_admin:password@cluster.mongodb.net/civic_complaints?retryWrites=true&w=majority
   JWT_SECRET=your-secret-key-min-32-characters-long
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   TWILIO_ACCOUNT_SID=your-twilio-sid
   TWILIO_AUTH_TOKEN=your-twilio-token
   TWILIO_PHONE_NUMBER=+1234567890
   FRONTEND_CITIZEN_URL=https://citizen-app-domain.vercel.app
   FRONTEND_ADMIN_URL=https://admin-app-domain.vercel.app
   ```

3. Ensure your GitHub repository is up to date:
   ```bash
   git add .
   git commit -m "Production ready"
   git push origin main
   ```

#### Step 2: Create Render Account & Deploy

1. Go to [Render.com](https://render.com)
2. Sign up with GitHub account
3. Connect your GitHub repository
4. Create a new Web Service:
   - Select your repository
   - Name: `my-desh-civic-backend`
   - Root Directory: `backend`
   - Environment: Node
   - Build Command: `npm install`
   - Start Command: `node src/server.js`
5. Add Environment Variables:
   - Click "Environment"
   - Add all variables from `.env`:
     - `MONGO_URI`
     - `JWT_SECRET`
     - `CLOUDINARY_CLOUD_NAME`
     - `CLOUDINARY_API_KEY`
     - `CLOUDINARY_API_SECRET`
     - `TWILIO_ACCOUNT_SID`
     - `TWILIO_AUTH_TOKEN`
     - `TWILIO_PHONE_NUMBER`
     - `FRONTEND_CITIZEN_URL`
     - `FRONTEND_ADMIN_URL`
     - `NODE_ENV=production`
6. Click "Create Web Service"
7. Wait for deployment (3-5 minutes)
8. Note your backend URL: `https://my-desh-civic-backend.onrender.com`

**Render free tier note:** Service spins down after 15 mins of inactivity. Upgrade to paid plan if you want always-on service.

---

### Option B: Deploy to Railway (Alternative)

1. Go to [Railway.app](https://railway.app)
2. Sign up with GitHub
3. Create new project → GitHub repo
4. Select backend folder
5. Configure environment variables in Railway dashboard
6. Deploy will start automatically
7. Get your API URL from Railway dashboard

---

## 3. Frontend Deployment (Vercel)

### Deploy Citizen App

#### Step 1: Update API Base URL

In [frontend/citizen/src/api/client.js](../frontend/citizen/src/api/client.js):

```javascript
const client = axios.create({
  baseURL: process.env.VITE_API_URL || 'http://localhost:3000',
});
```

Create `.env.production` in `frontend/citizen/`:
```
VITE_API_URL=https://my-desh-civic-backend.onrender.com
```

#### Step 2: Deploy to Vercel

1. Go to [Vercel.com](https://vercel.com)
2. Sign up with GitHub
3. Click "New Project"
4. Select your repository
5. Configure project:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend/citizen`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
6. Add Environment Variables:
   - `VITE_API_URL`: `https://my-desh-civic-backend.onrender.com`
7. Click "Deploy"
8. Note your citizen app URL: `https://citizen-app-xxxxx.vercel.app`

---

### Deploy Admin App

#### Step 1: Update API Base URL

In [frontend/admin/src/api/client.js](../frontend/admin/src/api/client.js):

Create `.env.production` in `frontend/admin/`:
```
VITE_API_URL=https://my-desh-civic-backend.onrender.com
```

#### Step 2: Deploy to Vercel

1. In Vercel dashboard, click "New Project"
2. Select same repository
3. Configure project:
   - **Root Directory**: `frontend/admin`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variables:
   - `VITE_API_URL`: `https://my-desh-civic-backend.onrender.com`
5. Click "Deploy"
6. Note your admin app URL: `https://admin-app-xxxxx.vercel.app`

---

## 4. Update Backend CORS & Environment

### Update Backend CORS

In [backend/src/server.js](../backend/src/server.js), update CORS:

```javascript
const cors = require('cors');

app.use(cors({
  origin: [
    process.env.FRONTEND_CITIZEN_URL || 'http://localhost:5173',
    process.env.FRONTEND_ADMIN_URL || 'http://localhost:5174'
  ],
  credentials: true
}));
```

### Update .env on Render/Railway

Set these environment variables:
- `FRONTEND_CITIZEN_URL`: `https://citizen-app-xxxxx.vercel.app`
- `FRONTEND_ADMIN_URL`: `https://admin-app-xxxxx.vercel.app`

---

## 5. Testing Production Deployment

### Test Backend API
```bash
curl https://my-desh-civic-backend.onrender.com/health
```

### Test Citizen App
Visit: `https://citizen-app-xxxxx.vercel.app`
- Test reporting an issue
- Test location detection
- Verify images upload to Cloudinary

### Test Admin Dashboard
Visit: `https://admin-app-xxxxx.vercel.app`
- Login with admin credentials
- View complaints
- Update complaint status

### Test Database
```bash
# In MongoDB Atlas
# Check collections: Users, Complaints, Departments, Upvotes, OTPs
# Verify data is being saved
```

---

## 6. Custom Domain Setup (Optional)

### Add Custom Domain to Vercel

1. In Vercel project settings → "Domains"
2. Add your domain (e.g., `civic.yourcompany.com`)
3. Follow DNS configuration steps
4. Update backend CORS for new domains

### Setup SSL/HTTPS
- Vercel: Automatic (included)
- Render: Automatic (included)

---

## 7. Monitoring & Maintenance

### Monitor Backend (Render)
- Dashboard shows logs and performance
- Set up error alerts in settings

### Monitor Frontend (Vercel)
- Analytics available in dashboard
- Monitor build status and deploys

### Database Monitoring (MongoDB Atlas)
- Check connection metrics
- Monitor storage usage
- Set up alerts for quota limits

---

## 8. Troubleshooting

### Common Issues

**Backend not connecting to MongoDB:**
- Verify IP whitelist in MongoDB Atlas includes Render/Railway
- Check connection string has correct password
- Ensure database user has proper permissions

**Frontend showing 401/CORS errors:**
- Verify FRONTEND_CITIZEN_URL and FRONTEND_ADMIN_URL in backend env
- Check CORS configuration in backend
- Clear browser cache

**Cloudinary upload failing:**
- Verify Cloudinary credentials are correct
- Check upload preset name
- Ensure file size is under limit

**SMS not sending:**
- Verify Twilio credentials
- Check phone number format (+1 for US, +91 for India)
- Verify Twilio account has credits

---

## 9. Environment Variables Checklist

### Backend (Render/Railway)
- [ ] MONGO_URI
- [ ] JWT_SECRET (min 32 chars)
- [ ] CLOUDINARY_CLOUD_NAME
- [ ] CLOUDINARY_API_KEY
- [ ] CLOUDINARY_API_SECRET
- [ ] TWILIO_ACCOUNT_SID
- [ ] TWILIO_AUTH_TOKEN
- [ ] TWILIO_PHONE_NUMBER
- [ ] FRONTEND_CITIZEN_URL
- [ ] FRONTEND_ADMIN_URL
- [ ] NODE_ENV=production

### Frontend - Citizen (Vercel)
- [ ] VITE_API_URL

### Frontend - Admin (Vercel)
- [ ] VITE_API_URL

---

## 10. First Production Deploy Checklist

- [ ] MongoDB Atlas cluster created & accessible
- [ ] Backend deployed on Render/Railway
- [ ] Backend environment variables configured
- [ ] Citizen app deployed on Vercel
- [ ] Admin app deployed on Vercel
- [ ] API URLs configured in frontends
- [ ] Backend CORS updated for frontend URLs
- [ ] Test flow: Register → Report issue → Admin dashboard
- [ ] Images uploading correctly to Cloudinary
- [ ] SMS notifications sending
- [ ] Database has sample data
- [ ] SSL/HTTPS working on all apps
- [ ] Custom domains configured (if applicable)

---

## Support Links

- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com)
- [Cloudinary Upload Documentation](https://cloudinary.com/documentation/upload_widget)
- [Twilio SMS Documentation](https://www.twilio.com/docs/sms)
