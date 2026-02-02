# WebChat Application - Local Setup Guide

Follow these steps to run the application on your computer.

## Prerequisites
- Node.js installed
- Docker (for MongoDB)

## 1. Start Database (One-time setup)
Open a terminal and run:
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```
(If it says "name already in use", that's fine, it means it's already running!)

## 2. Start Backend
Open a **new terminal**, navigate to the project folder, and run:
```bash
cd backend
npm install  # Only needed the first time
npm start
```
You should see: `🚀 Complete Web Chat System running on http://localhost:3000`

## 3. Start Frontend
Open a **new terminal**, navigate to the project folder, and run:
```bash
cd frontend
npm install  # Only needed the first time
npm run dev -- --host
```
You should see: `➜  Local:   http://localhost:5174/`

## 4. Share Publicly (Optional)
To make it accessible on mobile:
Open a **new terminal** inside `frontend` folder and run:
```bash
cd frontend
# Make sure you are using port 5174 (or whatever port frontend started on)
ngrok http 5174
```
Copy the `https://....ngrok-free.dev` link and send it to your mobile!

## Troubleshooting
- **Port 3000 in use?** Run `fuser -k 3000/tcp` to kill the old process.
- **Port 5173/5174 in use?** The frontend will automatically pick the next available port. Just update your ngrok command to match.
