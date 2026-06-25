# Environment Variables Template

Copy and paste these sections when setting up environments on Render and Vercel.

## Backend Environment Variables (Render)

Copy all of these to Render's Environment section:

```
MONGO_URI=mongodb+srv://civic_admin:YOUR_PASSWORD@cluster.mongodb.net/civic_complaints?retryWrites=true&w=majority
JWT_SECRET=your-min-32-char-secret-key-change-this
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+91XXXXXXXXXX
NODE_ENV=production
FRONTEND_CITIZEN_URL=https://citizen-xxxxx.vercel.app
FRONTEND_ADMIN_URL=https://admin-xxxxx.vercel.app
```

**How to get these values:**

### MONGO_URI
1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Cluster → Connect → Drivers
3. Copy connection string
4. Replace `<password>` with your database user password

### JWT_SECRET
Generate a strong random string (min 32 characters):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Cloudinary
1. Go to [Cloudinary Dashboard](https://cloudinary.com/console)
2. Copy Cloud Name, API Key, and API Secret

### Twilio
1. Go to [Twilio Console](https://console.twilio.com)
2. Copy Account SID and Auth Token
3. Copy your Twilio phone number

---

## Frontend - Citizen App (Vercel)

Copy to Vercel's Environment section:

```
VITE_API_BASE_URL=https://my-desh-civic-backend.onrender.com/api
```

Replace `https://my-desh-civic-backend.onrender.com` with your actual Render backend URL.

---

## Frontend - Admin App (Vercel)

Copy to Vercel's Environment section:

```
VITE_API_BASE_URL=https://my-desh-civic-backend.onrender.com/api
```

Replace `https://my-desh-civic-backend.onrender.com` with your actual Render backend URL.

---

## Local Development (.env files)

### Backend (.env)
```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/civic_complaints
JWT_SECRET=dev-secret-key-min-32-chars-for-production
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+91XXXXXXXXXX
FRONTEND_CITIZEN_URL=http://localhost:5500
FRONTEND_ADMIN_URL=http://localhost:5501
```

### Citizen App (.env)
```
VITE_API_BASE_URL=http://localhost:5000/api
```

### Admin App (.env)
```
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Security Best Practices

1. **Never commit .env files** to git
2. **Never share JWT_SECRET** - generate a new one for production
3. **Rotate API keys** periodically
4. **Use strong passwords** - minimum 32 characters
5. **Enable 2FA** on MongoDB Atlas and Twilio
6. **Whitelist IPs** in MongoDB Atlas when possible
7. **Monitor logs** for unauthorized access attempts

---

## Testing Environment Variables

To verify your environment variables are correctly set:

### Backend
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://your-backend-url/api/health
```

### Frontend - Check Network Tab
1. Open browser DevTools → Network tab
2. Make an API call
3. Check request headers for `Authorization: Bearer token`
4. Check response headers for CORS headers

---

## Updating Environment Variables

### Render Backend
1. Dashboard → Service → Settings → Environment
2. Edit the variable
3. Service auto-redeploys

### Vercel Frontend
1. Project Settings → Environment Variables
2. Edit the variable
3. Redeploy from dashboard or push to git

---

## Secrets Management Best Practices

For additional security, consider using:

- **Render**: Secrets (same interface as env vars)
- **Vercel**: Secrets (under Settings → Sensitive Variables)
- **MongoDB Atlas**: Secrets Manager (Atlas > Access Manager > API Keys)
- **Twilio**: Environment Variables in your code

---

## Troubleshooting

### "Undefined" errors in production
Check that all required env vars are set in production environment (Render/Vercel).

### "CORS error"
Verify FRONTEND_CITIZEN_URL and FRONTEND_ADMIN_URL are correct in backend.

### "Connection refused"
Check MONGO_URI is correct and MongoDB Atlas IP whitelist includes your deployment platform.

### "Authentication failed"
Verify JWT_SECRET is the same across all deployments.

For more help, see [DEPLOYMENT.md](./DEPLOYMENT.md) and [QUICK_DEPLOY.md](./QUICK_DEPLOY.md)
