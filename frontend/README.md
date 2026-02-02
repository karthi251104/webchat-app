# WebChat Application - Running Instructions

Follow these steps to run the application in your terminal. You will need **4 separate terminal tabs**.

## 1. Start the Database (MongoDB)
Ensure MongoDB is running on port 27017:
```bash
# If using a local service
sudo service mongodb start

# If using Docker
docker start mongodb
```

## 2. Start the Backend
Open **Terminal Tab 2** and run:
```bash
cd ~/Downloads/webchat/test2/backend
npm run dev
```
*Port: 3000*

## 3. Start the Frontend
Open **Terminal Tab 3** and run:
```bash
cd ~/Downloads/webchat/test2/frontend
npm run dev
```
*Port: 5173*

## 4. Public Access (ngrok)
To use the app on your phone, open **Terminal Tab 4**:
```bash
cd ~/Downloads/webchat/test2/frontend
ngrok http 5173
```
Copy the **https://...ngrok-free.dev** link and open it in your phone's browser!

---

## ⚙️ Configuration Reminder
For the app to communicate correctly:
1. Open `frontend/.env`
2. Ensure `VITE_API_BASE` is set.
   - For local use: `VITE_API_BASE=http://localhost:3000`
   - For mobile/ngrok use: Set this to your **Backend's** public URL if using one.
